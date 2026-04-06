import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { BarChart3, Eye, EyeOff, X, Loader2 } from 'lucide-react';


const Alert = ({ message, onClose }) => (
  <div style={{
    display: 'flex',
    alignItems: 'flex-start',
    gap: '10px',
    padding: '12px 14px',
    backgroundColor: '#FEF2F2',
    border: '1px solid #FECACA',
    borderRadius: '10px',
    fontSize: '14px',
    color: '#991B1B',
    lineHeight: '1.5',
  }}>
    <span style={{ flex: 1 }}>{message}</span>
    <button
      onClick={onClose}
      style={{
        background: 'none',
        border: 'none',
        cursor: 'pointer',
        color: '#B91C1C',
        padding: '0',
        display: 'flex',
        alignItems: 'center',
        flexShrink: 0,
      }}
    >
      <X size={16} />
    </button>
  </div>
);

const InputField = ({ label, type: initialType = 'text', name, value, onChange, placeholder, required, autoComplete }) => {
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = initialType === 'password';
  const type = isPassword && showPassword ? 'text' : initialType;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
      <label style={{
        fontSize: '14px',
        fontWeight: '500',
        color: '#374151',
        letterSpacing: '0.01em',
      }}>
        {label}
        {required && <span style={{ color: '#EF4444', marginLeft: '3px' }}>*</span>}
      </label>
      <div style={{ position: 'relative' }}>
        <input
          type={type}
          name={name}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          required={required}
          autoComplete={autoComplete}
          style={{
            width: '100%',
            padding: isPassword ? '10px 42px 10px 14px' : '10px 14px',
            fontSize: '15px',
            color: '#111827',
            backgroundColor: '#F9FAFB',
            border: '1.5px solid #E5E7EB',
            borderRadius: '10px',
            outline: 'none',
            transition: 'border-color 0.15s, box-shadow 0.15s',
            boxSizing: 'border-box',
          }}
          onFocus={e => {
            e.target.style.borderColor = '#6366F1';
            e.target.style.boxShadow = '0 0 0 3px rgba(99,102,241,0.12)';
            e.target.style.backgroundColor = '#fff';
          }}
          onBlur={e => {
            e.target.style.borderColor = '#E5E7EB';
            e.target.style.boxShadow = 'none';
            e.target.style.backgroundColor = '#F9FAFB';
          }}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword(p => !p)}
            style={{
              position: 'absolute',
              right: '12px',
              top: '50%',
              transform: 'translateY(-50%)',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: '#9CA3AF',
              display: 'flex',
              alignItems: 'center',
              padding: 0,
            }}
          >
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        )}
      </div>
    </div>
  );
};

const SubmitButton = ({ loading, children }) => (
  <button
    type="submit"
    disabled={loading}
    style={{
      width: '100%',
      padding: '12px',
      backgroundColor: loading ? '#A5B4FC' : '#4F46E5',
      color: '#fff',
      fontSize: '15px',
      fontWeight: '600',
      border: 'none',
      borderRadius: '10px',
      cursor: loading ? 'not-allowed' : 'pointer',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '8px',
      transition: 'background-color 0.15s, transform 0.1s',
      letterSpacing: '0.02em',
    }}
    onMouseEnter={e => { if (!loading) e.target.style.backgroundColor = '#4338CA'; }}
    onMouseLeave={e => { if (!loading) e.target.style.backgroundColor = '#4F46E5'; }}
    onMouseDown={e => { if (!loading) e.currentTarget.style.transform = 'scale(0.99)'; }}
    onMouseUp={e => { e.currentTarget.style.transform = 'scale(1)'; }}
  >
    {loading && <Loader2 size={18} style={{ animation: 'spin 1s linear infinite' }} />}
    {children}
  </button>
);

/* ─── Demo credentials row ─── */
const CredRow = ({ role, email, password }) => (
  <div style={{
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '8px 0',
    borderBottom: '1px solid #F3F4F6',
    fontSize: '13px',
    gap: '12px',
  }}>
    <span style={{
      fontWeight: '600',
      color: '#4F46E5',
      minWidth: '60px',
      fontSize: '12px',
      textTransform: 'uppercase',
      letterSpacing: '0.05em',
    }}>{role}</span>
    <span style={{ color: '#6B7280', fontFamily: 'monospace', fontSize: '12.5px' }}>
      {email}
    </span>
    <span style={{ color: '#9CA3AF', fontFamily: 'monospace', fontSize: '12.5px' }}>
      {password}
    </span>
  </div>
);

const Login = () => {
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();
  const { login } = useAuth();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(formData);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>

      <div style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #EEF2FF 0%, #F8FAFC 60%, #E0E7FF 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px 16px',
        fontFamily: "'Inter', system-ui, sans-serif",
      }}>
        <div style={{ width: '100%', maxWidth: '420px' }}>

          {/* ── Header ── */}
          <div style={{ textAlign: 'center', marginBottom: '32px' }}>
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '64px',
              height: '64px',
              background: 'linear-gradient(135deg, #4F46E5, #7C3AED)',
              borderRadius: '18px',
              marginBottom: '20px',
              boxShadow: '0 8px 24px rgba(79,70,229,0.3)',
            }}>
              <BarChart3 size={30} color="#fff" />
            </div>
            <h1 style={{
              fontSize: '26px',
              fontWeight: '700',
              color: '#111827',
              margin: '0 0 8px',
              letterSpacing: '-0.02em',
            }}>
              Welcome back
            </h1>
            <p style={{ fontSize: '15px', color: '#6B7280', margin: 0 }}>
              Sign in to access your finance dashboard
            </p>
          </div>

          {/* ── Form Card ── */}
          <div style={{
            backgroundColor: '#fff',
            borderRadius: '20px',
            boxShadow: '0 4px 32px rgba(0,0,0,0.08), 0 1px 4px rgba(0,0,0,0.04)',
            padding: '36px 32px',
            marginBottom: '20px',
          }}>
            <form onSubmit={handleSubmit} noValidate>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>

                {error && <Alert message={error} onClose={() => setError('')} />}

                <InputField
                  label="Email Address"
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="you@example.com"
                  required
                  autoComplete="email"
                />

                <InputField
                  label="Password"
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Enter your password"
                  required
                  autoComplete="current-password"
                />

                <div style={{ paddingTop: '4px' }}>
                  <SubmitButton loading={loading}>
                    {loading ? 'Signing in…' : 'Sign In'}
                  </SubmitButton>
                </div>

              </div>
            </form>

            {/* ── Demo Credentials ── */}
            <div style={{
              marginTop: '28px',
              padding: '16px',
              backgroundColor: '#F9FAFB',
              borderRadius: '12px',
              border: '1px solid #F3F4F6',
            }}>
              <p style={{
                fontSize: '11px',
                fontWeight: '700',
                color: '#9CA3AF',
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                margin: '0 0 12px',
              }}>
                Demo Accounts
              </p>
              <CredRow role="Admin"    email="admin@finance.com"    password="admin123" />
              <CredRow role="Analyst"  email="analyst@finance.com"  password="analyst123" />
              <div style={{ padding: '8px 0', fontSize: '13px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
                <span style={{ fontWeight: '600', color: '#4F46E5', minWidth: '60px', fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Viewer</span>
                <span style={{ color: '#6B7280', fontFamily: 'monospace', fontSize: '12.5px' }}>viewer@finance.com</span>
                <span style={{ color: '#9CA3AF', fontFamily: 'monospace', fontSize: '12.5px' }}>viewer123</span>
              </div>
            </div>
          </div>

          {/* ── Footer ── */}
          <p style={{ textAlign: 'center', fontSize: '13px', color: '#9CA3AF', margin: 0 }}>
            Finance Dashboard — Role-Based Access Control Demo
          </p>

        </div>
      </div>
    </>
  );
};

export default Login;