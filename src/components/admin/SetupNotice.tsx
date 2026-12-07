import { useAuth } from '../../context/AuthContext';
import { useSite } from '../../context/SiteContext';

export default function SetupNotice() {
  const { supabaseConfigured, schemaMissing } = useSite();
  const { authSchemaMissing } = useAuth();

  if (supabaseConfigured && !schemaMissing && !authSchemaMissing) return null;

  return (
    <div
      className="notice-banner notice-banner--warning"
      style={{ marginBottom: 20, overflowWrap: 'anywhere', wordBreak: 'break-word' }}
    >
      {!supabaseConfigured ? (
        <>
          <strong>Supabase environment variables are not configured.</strong> Add{' '}
          <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> to{' '}
          <code>.env.local</code> (see <code>.env.example</code> and{' '}
          <code>SUPABASE_SETUP.md</code>) before signing in or saving changes.
        </>
      ) : (
        <>
          <strong>Database schema upgrade required on Supabase.</strong> Run{' '}
          <code>supabase/complete_setup.sql</code> (or{' '}
          <code>supabase/migrations/202612060002_business_management_upgrade.sql</code>) in your
          Supabase SQL Editor. It creates all tables/policies and automatically registers your
          existing owner account in <code>public.admin_users</code>.
        </>
      )}
    </div>
  );
}
