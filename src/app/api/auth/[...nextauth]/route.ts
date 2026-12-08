import NextAuth from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";
import { authService } from "../../../../services/authService";
import { NextRequest, NextResponse } from "next/server";

function mapBackendAuthToUser(
  rawData: any,
  fallback: { email: string; fullName?: string; mobileNumber?: string; isRegister?: boolean }
) {
  const data = rawData.user || rawData.vendor || rawData.profile || rawData.data || rawData;

  const resolvedVendorId =
    rawData.vendor_id ||
    data.vendor_id ||
    rawData.vendorId ||
    data.vendorId ||
    rawData.raw_vendor_id ||
    data.raw_vendor_id ||
    rawData.vendor?.vendor_id ||
    rawData.vendor?.id ||
    rawData.user?.vendor_id ||
    rawData.user?.id ||
    data.id ||
    rawData.id;

  const firstName = data.first_name || data.firstName || "";
  const lastName = data.last_name || data.lastName || "";
  let fullName =
    data.full_name ||
    data.fullName ||
    data.name ||
    (firstName || lastName ? `${firstName} ${lastName}`.trim() : "");
  let mobileNum =
    data.mobile_number ||
    data.mobileNumber ||
    data.mobile ||
    data.phone ||
    data.phone_number ||
    data.phoneNumber ||
    "";

  if (!fullName && fallback.fullName) fullName = fallback.fullName;
  if (!mobileNum && fallback.mobileNumber) mobileNum = fallback.mobileNumber;

  const loc =
    data.business_location ||
    data.businessLocation ||
    data.location ||
    data.business_address ||
    data.address ||
    "";
  const comp = data.company_name || data.companyName || data.business_name || data.company || "";
  const trn =
    data.tax_registration_number ||
    data.taxRegistrationNumber ||
    data.trn_number ||
    data.trn ||
    data.tax_id ||
    data.taxId ||
    "";

  const rawAccountEntity = (
    data.account_entity_type ||
    data.accountEntityType ||
    data.account_type ||
    data.entity_type ||
    data.account_entity ||
    data.entity ||
    ""
  )
    .toString()
    .toUpperCase();

  let accountEntityType = "";
  if (rawAccountEntity.includes("INDIVIDUAL")) {
    accountEntityType = "INDIVIDUAL";
  } else if (rawAccountEntity.includes("COMPANY") || rawAccountEntity.includes("BUSINESS")) {
    accountEntityType = "COMPANY";
  } else {
    accountEntityType = rawAccountEntity;
  }

  const rawUserType = (
    data.user_type ||
    data.userType ||
    data.role ||
    data.account_role ||
    data.type ||
    ""
  )
    .toString()
    .toUpperCase();

  const categoryInterested =
    data.category_interested ||
    data.categoryInterested ||
    data.categories_interested ||
    data.categories ||
    "";
  const businessType = data.business_type || data.businessType || "";
  const userCountry = fallback.isRegister ? "" : data.country || data.region || "";

  return {
    id: resolvedVendorId ? String(resolvedVendorId) : fallback.email,
    email: data.email || rawData.email || fallback.email,
    name: fullName,
    full_name: fullName,
    first_name: firstName,
    last_name: lastName,
    vendor_id: resolvedVendorId ? String(resolvedVendorId) : undefined,
    user_type: rawUserType || "BUYER",
    mobile: mobileNum,
    phone: mobileNum,
    country: userCountry,
    location: loc,
    business_location: loc,
    company_name: comp,
    tax_id: trn,
    business_type: businessType,
    address: data.address || data.business_address || loc,
    account_entity_type: accountEntityType,
    category_interested: categoryInterested,
    is_new_user: rawData?.is_new_user !== undefined ? Boolean(rawData.is_new_user) : Boolean(fallback.isRegister),
  };
}

const handler = NextAuth({
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID || "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
    }),
    CredentialsProvider({
      name: "OTP",
      credentials: {
        email: { label: "Email / Phone", type: "text" },
        otp: { label: "OTP", type: "text" },
        isRegister: { label: "Is Register", type: "text" },
        fullName: { label: "Full Name", type: "text" },
        mobileNumber: { label: "Mobile Number", type: "text" }
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.otp) return null;

        try {
          const isReg = credentials.isRegister === 'true';
          const res = isReg
            ? await authService.verifyRegistrationOtp({
                email: credentials.email,
                otp: credentials.otp,
              })
            : await authService.verifyLoginOtp({
                email: credentials.email,
                otp: credentials.otp,
              });

          if (res.success && res.data) {
            return mapBackendAuthToUser(res.data, {
              email: credentials.email,
              fullName: credentials.fullName,
              mobileNumber: credentials.mobileNumber,
              isRegister: isReg,
            });
          }
          return null;
        } catch (error) {
          console.error("Auth error:", error);
          return null;
        }
      }
    })
  ],
  session: {
    strategy: "jwt",
  },
  pages: {
    signIn: '/',
    error: '/',
  },
  callbacks: {
    async signIn({ user, account }) {
      if (account?.provider === 'google') {
        if (!user?.email) return false;
        const email = user.email.trim().toLowerCase();
        const fallbackName = (user.name || '').trim();
        try {
          const res = await authService.googleAuth({
            id_token: account.id_token,
            access_token: account.access_token,
            email,
            name: fallbackName,
          });
          if (res?.success && res.data) {
            const mapped = mapBackendAuthToUser(res.data, {
              email,
              fullName: fallbackName,
              isRegister: Boolean((res.data as any)?.is_new_user),
            });
            Object.assign(user, mapped);
            return true;
          }

          // If upstream backend has not yet deployed /api/auth/google/ (404/405/502),
          // resolve existing account via /api/auth/register/complete-profile/ or allow verified Google session into onboarding.
          if (!res?.status || res.status === 404 || res.status === 405 || res.status >= 500) {
            const profileRes = await authService.getProfile(email).catch(() => null);
            if (profileRes?.success && profileRes.data) {
              const mapped = mapBackendAuthToUser(profileRes.data, {
                email,
                fullName: fallbackName,
                isRegister: false,
              });
              Object.assign(user, mapped);
              return true;
            }
            Object.assign(user, mapBackendAuthToUser({}, { email, fullName: fallbackName, isRegister: true }));
            return true;
          }

          return `/?error=AccessDenied`;
        } catch (error) {
          console.error("Google sign-in sync error:", error);
          Object.assign(user, mapBackendAuthToUser({}, { email, fullName: fallbackName, isRegister: true }));
          return true;
        }
      }
      return true;
    },
    async jwt({ token, user, trigger, session }) {
      // Handle session update
      if (trigger === "update" && session) {
        if (session.vendor_id !== undefined) token.vendor_id = session.vendor_id;
        if (session.id !== undefined) token.id = session.id;
        if (session.full_name !== undefined) token.full_name = session.full_name;
        if (session.name !== undefined) token.name = session.name;
        if (session.mobile !== undefined) token.mobile = session.mobile;
        if (session.phone !== undefined) token.phone = session.phone;
        if (session.country !== undefined) token.country = session.country;
        if (session.company_name !== undefined) token.company_name = session.company_name;
        if (session.business_location !== undefined) token.business_location = session.business_location;
        if (session.business_type !== undefined) token.business_type = session.business_type;
        if (session.tax_id !== undefined) token.tax_id = session.tax_id;
        if (session.address !== undefined) token.address = session.address;
        if (session.account_entity_type !== undefined) token.account_entity_type = session.account_entity_type;
        if (session.user_type !== undefined) token.user_type = session.user_type;
        if (session.category_interested !== undefined) token.category_interested = session.category_interested;
        if (session.is_new_user !== undefined) token.is_new_user = session.is_new_user;
      }

      if (user) {
        const u = user as any;
        token.id = u.id || u.vendor_id;
        token.vendor_id = u.vendor_id || u.id;
        token.user_type = u.user_type;
        token.mobile = u.mobile;
        token.phone = u.phone;
        token.country = u.country;
        token.location = u.location;
        token.business_location = u.business_location;
        token.company_name = u.company_name;
        token.tax_id = u.tax_id;
        token.business_type = u.business_type;
        token.address = u.address;
        token.full_name = u.full_name;
        token.first_name = u.first_name;
        token.last_name = u.last_name;
        token.account_entity_type = u.account_entity_type;
        token.category_interested = u.category_interested;
        token.is_new_user = Boolean(u.is_new_user);
        if (u.name) token.name = u.name;
      }

      // Self-healing check: Always ensure token has up-to-date vendor_id matching DB
      if (token.email) {
        const now = Date.now();
        const lastCheck = (token._last_vendor_check as number) || 0;
        if (!token._last_vendor_check || now - lastCheck > 15000 || trigger === "update") {
          token._last_vendor_check = now;
          try {
            const profileRes = await authService.getProfile(token.email as string);
            if (profileRes?.success && profileRes.data) {
              const freshVid = profileRes.data.vendor_id || profileRes.data.raw_vendor_id || profileRes.data.id;
              if (freshVid) {
                token.vendor_id = String(freshVid);
                token.id = String(freshVid);
              }
            }
          } catch {
            // non-blocking fallback
          }
        }
      }

      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        const u = session.user as any;
        u.id = token.id || token.vendor_id || token.sub;
        u.vendor_id = token.vendor_id || token.id;
        u.user_type = token.user_type;
        u.mobile = token.mobile;
        u.phone = token.phone || token.mobile;
        u.country = token.country;
        u.location = token.location;
        u.business_location = token.business_location || token.location;
        u.company_name = token.company_name;
        u.tax_id = token.tax_id;
        u.business_type = token.business_type;
        u.address = token.address;
        u.full_name = token.full_name;
        u.first_name = token.first_name;
        u.last_name = token.last_name;
        u.account_entity_type = token.account_entity_type;
        u.category_interested = token.category_interested;
        u.is_new_user = Boolean(token.is_new_user);
        if (token.name) u.name = token.name;
        if (!u.name && token.full_name) u.name = token.full_name;
      }
      return session;
    }
  },
  secret: process.env.NEXTAUTH_SECRET || "dummy-secret-for-development-12345",
});

const NEXTAUTH_ACTIONS = new Set([
  'signin',
  'signout',
  'session',
  'csrf',
  'providers',
  'callback',
  'error',
  '_log',
]);

async function proxyAuthToBackend(req: NextRequest, pathSegments: string[]) {
  const backendTarget = (
    process.env.BACKEND_API_URL ||
    process.env.BACKEND_APT_URL ||
    process.env.INTERNAL_BACKEND_URL ||
    process.env.API_BASE_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    process.env.NEXT_PUBLIC_BACKEND_URL ||
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    'https://dev.surplusmarket.com'
  ).replace(/\/$/, '');

  const path = pathSegments.join('/');
  const search = req.nextUrl.search || '';
  const targetUrl = `${backendTarget}/api/auth/${path}${path.endsWith('/') ? '' : '/'}${search}`;

  const headers = new Headers(req.headers);
  headers.delete('host');

  const body = req.method !== 'GET' && req.method !== 'HEAD' ? await req.arrayBuffer() : undefined;

  try {
    const res = await fetch(targetUrl, {
      method: req.method,
      headers: headers,
      body: body,
      redirect: 'manual',
    });

    const resHeaders = new Headers(res.headers);
    resHeaders.delete('content-encoding');

    return new NextResponse(res.body, {
      status: res.status,
      statusText: res.statusText,
      headers: resHeaders,
    });
  } catch (err: any) {
    console.error(`[NextAuth Route Proxy] Error proxying /api/auth/${path} to backend:`, err);
    return NextResponse.json(
      { success: false, message: 'Authentication server connection error' },
      { status: 502 }
    );
  }
}

export async function GET(req: NextRequest, context: any) {
  const resolvedParams = await Promise.resolve(context?.params || {});
  const nextauth: string[] = resolvedParams?.nextauth || [];
  const action = nextauth[0];

  if (action && !NEXTAUTH_ACTIONS.has(action)) {
    return proxyAuthToBackend(req, nextauth);
  }

  const resolvedContext = {
    ...context,
    params: resolvedParams,
  };

  try {
    const res = await (handler as any)(req, resolvedContext);
    if (action === 'session') {
      if (!res || res.status >= 500) {
        return NextResponse.json({}, { status: 200, headers: { 'Content-Type': 'application/json' } });
      }
    }
    return res;
  } catch (err) {
    if (action === 'session') {
      return NextResponse.json({}, { status: 200, headers: { 'Content-Type': 'application/json' } });
    }
    throw err;
  }
}

export async function POST(req: NextRequest, context: any) {
  const resolvedParams = await Promise.resolve(context?.params || {});
  const nextauth: string[] = resolvedParams?.nextauth || [];
  const action = nextauth[0];

  if (action && !NEXTAUTH_ACTIONS.has(action)) {
    return proxyAuthToBackend(req, nextauth);
  }

  const resolvedContext = {
    ...context,
    params: resolvedParams,
  };

  return (handler as any)(req, resolvedContext);
}
