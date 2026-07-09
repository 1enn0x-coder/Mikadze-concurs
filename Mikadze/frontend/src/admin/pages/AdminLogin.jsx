import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { loginAdmin } from "../adminApi";
import { saveAdminSession, isAdminLoggedIn } from "../adminAuth";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateAdminLogin(values) {
  const fieldErrors = {
    email: "",
    password: "",
  };

  const email = values.email.trim();
  const password = values.password;

  if (!email) {
    fieldErrors.email = "Please enter your email.";
  } else if (!EMAIL_REGEX.test(email)) {
    fieldErrors.email = "Please enter a valid email address.";
  }

  if (!password) {
    fieldErrors.password = "Please enter your password.";
  } else if (password.length < 6) {
    fieldErrors.password = "Password is too short.";
  }

  return fieldErrors;
}

export default function AdminLogin() {
  const navigate = useNavigate();
  const location = useLocation();
  const emailRef = useRef(null);
  const passwordRef = useRef(null);

  const [form, setForm] = useState({
    email: "",
    password: "",
  });

  const [fieldErrors, setFieldErrors] = useState({
    email: "",
    password: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const from = location.state?.from?.pathname || "/admin";

  useEffect(() => {
    if (isAdminLoggedIn()) {
      navigate("/admin", { replace: true });
    }
  }, [navigate]);

  const focusFirstInvalidField = (errors) => {
    if (errors.email && emailRef.current) {
      emailRef.current.focus();
      return;
    }

    if (errors.password && passwordRef.current) {
      passwordRef.current.focus();
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));

    setError("");

    if (fieldErrors[name]) {
      const nextErrors = validateAdminLogin({
        ...form,
        [name]: value,
      });

      setFieldErrors((prev) => ({
        ...prev,
        [name]: nextErrors[name],
      }));
    }
  };

  const handleBlur = (e) => {
    const { name, value } = e.target;

    const nextErrors = validateAdminLogin({
      ...form,
      [name]: value,
    });

    setFieldErrors((prev) => ({
      ...prev,
      [name]: nextErrors[name],
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const nextErrors = validateAdminLogin(form);
    setFieldErrors(nextErrors);

    if (Object.values(nextErrors).some(Boolean)) {
      focusFirstInvalidField(nextErrors);
      return;
    }

    setLoading(true);

    try {
      const data = await loginAdmin({
        email: form.email.trim(),
        password: form.password,
      });

      saveAdminSession(data.token, data.admin);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-vh-100 d-flex align-items-center justify-content-center bg-light px-3">
      <div
        className="card shadow-sm border-0"
        style={{ maxWidth: "420px", width: "100%" }}
      >
        <div className="card-body p-4">
          <h2 className="h4 mb-3 text-center text-dark">Admin Login</h2>

          {error ? (
            <div className="alert alert-danger py-2" role="alert">
              {error}
            </div>
          ) : null}

          <form onSubmit={handleSubmit} className="d-grid gap-3" noValidate>
            <div>
              <label htmlFor="email" className="form-label text-dark">
                Email
              </label>
              <input
                ref={emailRef}
                id="email"
                name="email"
                type="email"
                className={`form-control ${fieldErrors.email ? "is-invalid" : ""}`}
                value={form.email}
                onChange={handleChange}
                onBlur={handleBlur}
                autoComplete="email"
                aria-invalid={Boolean(fieldErrors.email)}
              />
              {fieldErrors.email ? (
                <div className="invalid-feedback">{fieldErrors.email}</div>
              ) : null}
            </div>

            <div>
              <label htmlFor="password" className="form-label text-dark">
                Password
              </label>
              <input
                ref={passwordRef}
                id="password"
                name="password"
                type="password"
                className={`form-control ${fieldErrors.password ? "is-invalid" : ""}`}
                value={form.password}
                onChange={handleChange}
                onBlur={handleBlur}
                autoComplete="current-password"
                aria-invalid={Boolean(fieldErrors.password)}
              />
              {fieldErrors.password ? (
                <div className="invalid-feedback">{fieldErrors.password}</div>
              ) : null}
            </div>

            <button type="submit" className="btn btn-dark" disabled={loading}>
              {loading ? "Signing in..." : "Sign in"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
