# Immediate Security Action Items
## Critical Fixes Required ASAP

**Priority Level:** 🔴 URGENT
**Estimated Time to Complete:** 1-2 weeks
**Risk if Delayed:** App compromise, data breach, regulatory violations

---

## 🚨 THIS WEEK (Days 1-7)

### Day 1: Secrets Management

**Task:** Remove all hardcoded secrets from source code

**Files to Update:**
- `src/services/supabaseClient.ts`
- `src/config/config.ts`

**Steps:**
1. Install dependencies:
   ```bash
   npm install @react-native-dotenv react-native-config
   ```

2. Create `.env.production` (DO NOT COMMIT):
   ```env
   SUPABASE_URL=https://csmludmyfmpnmxgbyflr.supabase.co
   SUPABASE_ANON_KEY=eyJhbGc...
   STRIPE_PUBLISHABLE_KEY_LIVE=pk_live_...
   ```

3. Update `.gitignore`:
   ```
   .env
   .env.*
   !.env.example
   ```

4. Update code to use environment variables (see implementation guide)

**Verification:**
- [ ] No hardcoded secrets in `git grep -i "pk_live\|sk_live\|supabase"`
- [ ] Environment variables load correctly
- [ ] CI/CD configured to inject secrets

**Owner:** Backend Lead
**Estimated Time:** 4 hours

---

### Day 2: Disable Debug Logging in Production

**Task:** Remove all console.log statements that leak sensitive data

**Files to Update:**
- `src/config/config.ts` - Set `DEBUG_MODE: false` for production
- `src/services/AxiosService.ts` - Remove token logging
- `src/context/AuthContext.tsx` - Remove sensitive logging

**Steps:**
1. Install babel plugin:
   ```bash
   npm install --save-dev babel-plugin-transform-remove-console
   ```

2. Update `babel.config.js`:
   ```javascript
   module.exports = function(api) {
     const isProduction = process.env.NODE_ENV === 'production';

     return {
       presets: ['babel-preset-expo'],
       plugins: [
         // Remove console.* in production
         isProduction && ['transform-remove-console', {
           exclude: ['error', 'warn']
         }]
       ].filter(Boolean)
     };
   };
   ```

3. Replace sensitive logging:
   ```typescript
   // BEFORE (INSECURE):
   console.log('Token:', token);

   // AFTER (SECURE):
   if (__DEV__) {
     console.log('Token present:', !!token);
   }
   ```

**Verification:**
- [ ] Production build has no `console.log` in bundle
- [ ] No tokens/secrets in logs
- [ ] Error logging still works

**Owner:** Mobile Lead
**Estimated Time:** 3 hours

---

### Day 3: Implement Session Timeout

**Task:** Add 15-minute idle timeout and 4-hour absolute timeout

**Files to Create:**
- `src/services/sessionManager.ts` (see implementation guide)

**Files to Update:**
- `src/context/AuthContext.tsx`
- `src/services/AxiosService.ts`
- `app/_layout.tsx`

**Steps:**
1. Copy `sessionManager.ts` from implementation guide

2. Initialize in app startup:
   ```typescript
   import sessionManager from './src/services/sessionManager';

   useEffect(() => {
     sessionManager.initialize({
       idleTimeout: 15 * 60 * 1000, // 15 minutes
       absoluteTimeout: 4 * 60 * 60 * 1000, // 4 hours
       maxConcurrentSessions: 3
     });
   }, []);
   ```

3. Add activity tracking:
   ```typescript
   // In AxiosService request interceptor
   sessionManager.recordActivity();

   // In navigation listener
   sessionManager.recordActivity();
   ```

**Verification:**
- [ ] Session expires after 15 min idle
- [ ] Session expires after 4 hours absolute
- [ ] User is logged out and shown alert
- [ ] Activity resets timeout

**Owner:** Frontend Lead
**Estimated Time:** 6 hours

---

### Day 4-5: Basic Rate Limiting

**Task:** Implement client-side rate limiting to prevent abuse

**Files to Create:**
- `src/services/rateLimiter.ts`

**Implementation:**

```typescript
// src/services/rateLimiter.ts
class RateLimiter {
  private requests: Map<string, number[]> = new Map();

  /**
   * Check if request is allowed
   * @param key - Unique key for this endpoint/action
   * @param maxRequests - Max requests allowed
   * @param windowMs - Time window in milliseconds
   */
  async isAllowed(
    key: string,
    maxRequests: number = 10,
    windowMs: number = 60000 // 1 minute
  ): Promise<boolean> {
    const now = Date.now();
    const timestamps = this.requests.get(key) || [];

    // Remove old timestamps outside window
    const recentTimestamps = timestamps.filter(
      ts => now - ts < windowMs
    );

    if (recentTimestamps.length >= maxRequests) {
      const oldestTimestamp = Math.min(...recentTimestamps);
      const waitTime = windowMs - (now - oldestTimestamp);

      throw new Error(
        `Rate limit exceeded. Try again in ${Math.ceil(waitTime / 1000)} seconds.`
      );
    }

    recentTimestamps.push(now);
    this.requests.set(key, recentTimestamps);
    return true;
  }

  /**
   * Apply rate limit to a function
   */
  withRateLimit<T>(
    fn: () => Promise<T>,
    key: string,
    maxRequests: number = 10,
    windowMs: number = 60000
  ): Promise<T> {
    return this.isAllowed(key, maxRequests, windowMs).then(() => fn());
  }
}

export default new RateLimiter();
```

**Usage:**

```typescript
// In login function
import rateLimiter from '../services/rateLimiter';

const login = async (email: string, password: string) => {
  await rateLimiter.isAllowed('login', 5, 60000); // 5 attempts per minute

  // ... rest of login logic
};
```

**Apply to:**
- Login: 5 attempts/minute
- Signup: 3 attempts/minute
- Password reset: 3 attempts/hour
- API calls: 100 requests/minute per endpoint

**Verification:**
- [ ] Rate limiting triggers correctly
- [ ] Clear error messages
- [ ] Limits are appropriate
- [ ] Backend also implements rate limiting

**Owner:** Backend + Frontend
**Estimated Time:** 8 hours

---

### Day 6-7: Security Headers (Web)

**Task:** Add security headers for web deployment

**Files to Create:**
- `public/_headers` (if using static hosting)
- Web server config (nginx/Apache/Cloudflare)

**Headers to Add:**

```
/*
  # Security Headers
  Strict-Transport-Security: max-age=31536000; includeSubDomains; preload
  Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self' data:; connect-src 'self' https://api.vestigeapp.com https://*.supabase.co; frame-ancestors 'none';
  X-Frame-Options: DENY
  X-Content-Type-Options: nosniff
  X-XSS-Protection: 1; mode=block
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=(), interest-cohort=()
```

**Cloudflare Workers (if using Cloudflare):**

```javascript
addEventListener('fetch', event => {
  event.respondWith(handleRequest(event.request))
})

async function handleRequest(request) {
  const response = await fetch(request)
  const newResponse = new Response(response.body, response)

  newResponse.headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload')
  newResponse.headers.set('X-Frame-Options', 'DENY')
  newResponse.headers.set('X-Content-Type-Options', 'nosniff')
  newResponse.headers.set('X-XSS-Protection', '1; mode=block')
  newResponse.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  newResponse.headers.set('Content-Security-Policy', "default-src 'self'; ...")

  return newResponse
}
```

**Verification:**
- [ ] Test with https://securityheaders.com
- [ ] Score should be A or higher
- [ ] App still functions correctly
- [ ] No CSP violations in console

**Owner:** DevOps
**Estimated Time:** 4 hours

---

## 📅 NEXT WEEK (Days 8-14)

### Week 2: Enhanced Security Measures

#### Priority 1: Jailbreak/Root Detection
- Install `jail-monkey` package
- Implement device security checks
- Add app exit on compromised devices
- **Time:** 8 hours

#### Priority 2: Basic Audit Logging
- Create `security_audit_log` table
- Log all auth events (login, logout, failures)
- Log MFA events
- Log session events
- **Time:** 6 hours

#### Priority 3: Improve Password Policy
- Increase minimum length to 12 characters
- Check against HaveIBeenPwned API
- Add password strength meter
- Implement password history (prevent reuse)
- **Time:** 6 hours

#### Priority 4: Account Lockout
- Track failed login attempts
- Lockout after 5 failures
- 30-minute lockout period
- Email notification on lockout
- **Time:** 8 hours

---

## 🛡️ VERIFICATION CHECKLIST

Before marking as complete, verify:

### Security Tests
- [ ] Run `npm audit` - no high/critical vulnerabilities
- [ ] Run `git grep -i "pk_live\|sk_live"` - no secrets in code
- [ ] Check production logs - no token/password leakage
- [ ] Test session timeout - expires correctly
- [ ] Test rate limiting - blocks after threshold
- [ ] Check security headers - passes securityheaders.com

### Penetration Testing (Basic)
- [ ] Try login with wrong password 10 times - should be rate limited
- [ ] Leave app idle for 20 minutes - should logout
- [ ] Try accessing API without token - should be rejected
- [ ] Try SQL injection in username field - should be sanitized
- [ ] Try XSS in profile bio - should be escaped

### Monitoring
- [ ] Set up error tracking (Sentry/DataDog)
- [ ] Set up security event alerts
- [ ] Review audit logs daily
- [ ] Monitor failed login attempts

---

## 📊 SUCCESS METRICS

After this week, you should have:

| Metric | Target | How to Measure |
|--------|--------|----------------|
| Secrets in Code | 0 | `git grep -i "pk_live\|sk_live\|supabase_anon"` |
| Session Timeout | 15 min idle | Manual test |
| Rate Limiting | Active | Try login 10x |
| Debug Logs | Removed | Check production bundle |
| Security Headers | Grade A | securityheaders.com |
| npm Vulnerabilities | 0 high/critical | `npm audit` |

---

## 🆘 IF SOMETHING GOES WRONG

### Rollback Plan
1. Keep old code in separate branch
2. Tag current production: `git tag pre-security-hardening`
3. Test all changes in staging first
4. Have rollback commands ready:
   ```bash
   git reset --hard pre-security-hardening
   git push --force origin main
   ```

### Emergency Contacts
- Security Lead: [email]
- DevOps On-Call: [phone]
- Backend Lead: [email]
- CTO: [email]

### Known Issues
- Session timeout may log out users during active typing - adjust timeout if complaints
- Rate limiting may block legitimate users on slow connections - monitor and adjust
- CSP headers may break third-party integrations - whitelist as needed

---

## 💰 COST BREAKDOWN (This Week)

| Item | Cost |
|------|------|
| Doppler Secrets Manager | $36/month |
| Sentry Error Tracking | $26/month |
| Developer Time (40 hours @ $100/hr) | $4,000 |
| **Total** | **$4,062** |

---

## 📝 NEXT STEPS (After This Week)

### Month 1: Critical Hardening
1. Certificate pinning
2. Multi-factor authentication
3. Enhanced encryption
4. Request signing

### Month 2-3: Advanced Security
1. Biometric authentication
2. Device fingerprinting
3. SIEM integration
4. Penetration testing

### Month 4-6: Compliance
1. SOC 2 audit preparation
2. Security documentation
3. Incident response plan
4. Compliance certification

---

**Document Owner:** Security Team
**Last Updated:** 2025-10-24
**Next Review:** Weekly during implementation

---

## ✅ SIGN-OFF

Before deploying to production, get sign-off from:

- [ ] Security Lead
- [ ] CTO
- [ ] DevOps Lead
- [ ] QA Lead
- [ ] Legal/Compliance

**Deployment Date:** _______________
**Deployed By:** _______________
**Verified By:** _______________
