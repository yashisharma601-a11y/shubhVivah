/**
 * ShubhVivah Client Authentication & Session Cleanup Utilities
 *
 * Provides safe purging of client-side authentication, session data,
 * and temporary form caches to ensure complete isolation between users.
 */

/**
 * Safely purges all client-side authentication tokens, session data,
 * and temporary form caches without wiping unrelated application state.
 */
export function clearClientAuthSession() {
  if (typeof window === "undefined") return;

  try {
    // 1. Clear session storage items related to auth and user sessions
    const sessionKeysToRemove = [
      "shubhvivah_session",
      "shubhvivah_user",
      "user",
      "auth_token",
      "session_id",
      "user_role",
      "login_identifier",
      "register_draft",
      "temp_login_data",
      "vendor_reg_draft",
    ];

    sessionKeysToRemove.forEach((key) => {
      try {
        sessionStorage.removeItem(key);
      } catch {
        // ignore
      }
    });

    // Scan sessionStorage for any auth-related temporary keys
    for (let i = sessionStorage.length - 1; i >= 0; i--) {
      try {
        const key = sessionStorage.key(i);
        if (key && /auth|user|login|token|session|creds|password|register/i.test(key)) {
          sessionStorage.removeItem(key);
        }
      } catch {
        // ignore
      }
    }

    // 2. Clear localStorage items specifically related to user auth or credentials
    const localKeysToRemove = [
      "shubhvivah_user",
      "auth_token",
      "remember_me_user",
      "user_session",
    ];

    localKeysToRemove.forEach((key) => {
      try {
        localStorage.removeItem(key);
      } catch {
        // ignore
      }
    });

    // Scan localStorage for any residual credentials or auth tokens
    for (let i = localStorage.length - 1; i >= 0; i--) {
      try {
        const key = localStorage.key(i);
        if (key && /auth_token|user_session|login_creds|password_draft/i.test(key)) {
          localStorage.removeItem(key);
        }
      } catch {
        // ignore
      }
    }

    // 3. Client-side cookie expiration safeguard
    document.cookie =
      "shubhvivah_session=; Path=/; Expires=Thu, 01 Jan 1970 00:00:01 GMT; Max-Age=0; SameSite=Lax;";
  } catch (err) {
    console.warn("Client auth cleanup warning:", err);
  }
}

/**
 * Executes a full authenticated session logout:
 * 1. Invokes the backend /api/auth/logout endpoint
 * 2. Purges client-side session and storage data
 * 3. Uses window.location.replace to redirect cleanly and replace history,
 *    preventing the browser back-button from resurrecting previous user views.
 *
 * @param {string} redirectUrl Destination URL after logout (default: "/login")
 */
export async function performLogout(redirectUrl = "/login") {
  try {
    await fetch("/api/auth/logout", {
      method: "POST",
      cache: "no-store",
      headers: {
        "Content-Type": "application/json",
        Pragma: "no-cache",
      },
    });
  } catch (err) {
    console.error("Logout API request error:", err);
  }

  // Purge all client-side auth data
  clearClientAuthSession();

  // Redirect cleanly with history replacement to protect sensitive views
  if (typeof window !== "undefined") {
    window.location.replace(redirectUrl);
  }
}
