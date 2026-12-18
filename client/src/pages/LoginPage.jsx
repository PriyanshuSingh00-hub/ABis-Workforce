import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, LockKeyhole, LogIn, Mail } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../services/api';
import { getInitials } from '../utils/formatters';

const DEMO_ROLES = [
  {
    label: 'Super Administrator',
    email: 'superadmin@demo.abis',
    password: 'Demo-Super-123!',
  },
  {
    label: 'HR Manager',
    email: 'hrmanager@demo.abis',
    password: 'Demo-HRManager-123!',
  },
  {
    label: 'HR Executive',
    email: 'hrexecutive@demo.abis',
    password: 'Demo-HRExecutive-123!',
  },
  {
    label: 'Department Manager',
    email: 'deptmanager@demo.abis',
    password: 'Demo-DeptManager-123!',
  },
  {
    label: 'Employee',
    email: 'employee@demo.abis',
    password: 'Demo-Employee-123!',
  },
];

const LoginPage = () => {
  const { isAuthenticated, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [selectedRole, setSelectedRole] = useState('');

  if (isAuthenticated) {
    return <Navigate to={location.state?.from?.pathname || '/'} replace />;
  }

  const handleLogin = async (event) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(email.trim(), password);
      navigate(location.state?.from?.pathname || '/', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Invalid email or password'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-brand">
          <div className="brand-mark">{getInitials('ABIS Workforce')}</div>
          <div>
            <div className="brand-title">ABIS Workforce</div>
            <div className="brand-subtitle">People Operations</div>
          </div>
        </div>

        <div className="login-heading">
          <h1>Sign in to your account</h1>
          <p>Enter your authorized credentials to continue.</p>
        </div>

        {error && <div className="login-error" role="alert">{error}</div>}

        {import.meta.env.DEV && (
          <div className="form-group" style={{ marginBottom: 16 }}>
            <span className="form-label">Demo roles</span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {DEMO_ROLES.map((role) => (
                <button
                  key={role.label}
                  type="button"
                  className={`btn btn-sm ${selectedRole === role.label ? 'btn-primary' : 'btn-secondary'}`}
                  aria-pressed={selectedRole === role.label}
                  onClick={() => {
                    setSelectedRole(role.label);
                    setEmail(role.email);
                    setPassword(role.password);
                    setError('');
                  }}
                >
                  {role.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <form onSubmit={handleLogin} className="login-form">
          <div className="form-group">
            <label className="form-label" htmlFor="login-email">Email address</label>
            <div className="login-input-wrap">
              <Mail size={17} />
              <input
                id="login-email"
                type="email"
                className="input"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
                placeholder="name@company.com"
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="login-password">Password</label>
            <div className="login-input-wrap">
              <LockKeyhole size={17} />
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                className="input login-password-input"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="current-password"
                placeholder="Enter your password"
                required
              />
              <button
                type="button"
                className="login-password-toggle"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-controls="login-password"
                aria-pressed={showPassword}
              >
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </div>

          <button type="submit" className="btn btn-primary login-submit" disabled={submitting}>
            <LogIn size={17} />
            {submitting ? 'Signing in...' : 'Sign in'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default LoginPage;
