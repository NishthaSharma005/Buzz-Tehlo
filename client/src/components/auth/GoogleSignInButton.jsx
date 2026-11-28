import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";

const GIS_SCRIPT_SRC = "https://accounts.google.com/gsi/client";
let gisLoadPromise = null;

function loadGoogleIdentityScript() {
  if (window.google?.accounts?.id) {
    return Promise.resolve();
  }
  if (gisLoadPromise) {
    return gisLoadPromise;
  }

  gisLoadPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${GIS_SCRIPT_SRC}"]`);
    const script = existing || document.createElement("script");

    const onLoad = () => {
      script.removeEventListener("load", onLoad);
      script.removeEventListener("error", onError);
      resolve();
    };
    const onError = () => {
      script.removeEventListener("load", onLoad);
      script.removeEventListener("error", onError);
      gisLoadPromise = null;
      reject(new Error("Failed to load Google Sign-In script."));
    };

    script.addEventListener("load", onLoad);
    script.addEventListener("error", onError);

    if (!existing) {
      script.src = GIS_SCRIPT_SRC;
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    }
  });

  return gisLoadPromise;
}

export default function GoogleSignInButton({ text = "continue_with" }) {
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
  const buttonRef = useRef(null);
  const { googleLogin } = useAuth();
  const { success, error } = useToast();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [scriptError, setScriptError] = useState("");

  useEffect(() => {
    if (!clientId) return undefined;

    let cancelled = false;
    const container = buttonRef.current;

    loadGoogleIdentityScript()
      .then(() => {
        if (cancelled || !container || !window.google?.accounts?.id) return;

        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: async (response) => {
            if (!response?.credential) {
              error("Google did not return a valid credential.");
              return;
            }
            setBusy(true);
            try {
              await googleLogin(response.credential);
              success("Signed in with Google!");
              navigate("/", { replace: true });
            } catch (err) {
              error(err.message || "Google Sign-In failed.");
            } finally {
              if (!cancelled) setBusy(false);
            }
          },
        });

        container.innerHTML = "";
        window.google.accounts.id.renderButton(container, {
          theme: "outline",
          size: "large",
          text,
          width: 340,
        });
      })
      .catch((err) => {
        if (!cancelled) {
          setScriptError(err.message || "Unable to load Google Sign-In.");
        }
      });

    return () => {
      cancelled = true;
      if (container) {
        container.innerHTML = "";
      }
    };
  }, [clientId, googleLogin, navigate, success, error, text]);

  if (!clientId) {
    return (
      <p className="google-btn-notice">
        Google Sign-In is unavailable until <code>VITE_GOOGLE_CLIENT_ID</code> is configured.
      </p>
    );
  }

  return (
    <div className="google-btn-wrap">
      {scriptError ? (
        <p className="google-btn-notice">{scriptError}</p>
      ) : (
        <div ref={buttonRef} className={busy ? "google-btn-busy" : ""} />
      )}
      {busy && <p className="google-btn-status">Signing in with Google…</p>}
    </div>
  );
}
