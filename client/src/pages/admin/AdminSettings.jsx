import AdminLayout from './AdminLayout';

const AdminSettings = () => (
  <AdminLayout
    title="Settings"
    description="Configure storefront preferences, payments, and notifications."
  >
    <div className="admin-grid admin-grid-cols-2">
      <section className="admin-card-light admin-settings-panel">
        <h3>Storefront</h3>
        <p className="admin-meta">Customize brand details and storefront appearance.</p>
        <div className="admin-list" style={{ marginTop: 24 }}>
          {[
            {
              title: 'Brand Identity',
              description: 'Logo, typography, color palette, footer links.',
            },
            {
              title: 'Homepage Sections',
              description: 'Hero banner, featured products, newsletter opt-in.',
            },
            {
              title: 'Navigation',
              description: 'Primary menu, footer navigation, landing links.',
            },
          ].map((item) => (
            <article key={item.title} className="admin-list-item">
              <div>
                <h4>{item.title}</h4>
                <p className="admin-meta">{item.description}</p>
              </div>
              <button type="button" className="admin-action-button" aria-label="Edit section">
                ✏️
              </button>
            </article>
          ))}
        </div>
      </section>

      <section className="admin-card-light admin-settings-panel">
        <h3>Operations</h3>
        <p className="admin-meta">Fine-tune payments, shipping, and system alerts.</p>
        <div className="admin-list" style={{ marginTop: 24 }}>
          {[
            {
              title: 'Payment Methods',
              description: 'Stripe, PayPal, bank transfer, alternative options.',
            },
            {
              title: 'Shipping Rules',
              description: 'Domestic, international, and express delivery tiers.',
            },
            {
              title: 'Notifications',
              description: 'Email, SMS, and in-app notifications for key events.',
            },
          ].map((item) => (
            <article key={item.title} className="admin-list-item">
              <div>
                <h4>{item.title}</h4>
                <p className="admin-meta">{item.description}</p>
              </div>
              <button type="button" className="admin-action-button" aria-label="Edit option">
                ✏️
              </button>
            </article>
          ))}
        </div>
      </section>
    </div>

    <section style={{ marginTop: 32 }}>
      <h3>System Preferences</h3>
      <div className="admin-list">
        {[
          {
            title: 'Maintenance Mode',
            description: 'Temporarily pause storefront activity for deployments.',
            status: 'Disabled',
          },
          {
            title: 'Auto Inventory Sync',
            description: 'Pull latest stock counts from warehouse every hour.',
            status: 'Enabled',
          },
          {
            title: 'GDPR Compliance',
            description: 'Cookie consent, data export requests, retention policy.',
            status: 'Enabled',
          },
        ].map((item) => (
          <article key={item.title} className="admin-list-item">
            <div>
              <h4>{item.title}</h4>
              <p className="admin-meta">{item.description}</p>
            </div>
            <span
              className={`admin-status ${
                item.status === 'Enabled' ? 'admin-status-success' : 'admin-status-warning'
              }`}
            >
              {item.status}
            </span>
          </article>
        ))}
      </div>
    </section>
  </AdminLayout>
);

export default AdminSettings;



