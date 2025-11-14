import AdminLayout from './AdminLayout';

const AdminDashboard = () => (
  <AdminLayout
    title="Dashboard"
    description="Monitor store performance, orders, and user activity at a glance."
  >
    <div className="admin-grid admin-grid-cols-4">
      {[
        { title: 'Total Orders', value: '1,234', note: '↑ 12% vs last month' },
        { title: 'Total Products', value: '456', note: '32 new this week' },
        { title: 'Active Users', value: '892', note: 'Live sessions · 87' },
        { title: 'Revenue (30d)', value: '$84,320', note: 'Avg. order $132.80' },
      ].map(({ title, value, note }) => (
        <article key={title} className="admin-card">
          <span className="admin-card-title">{title}</span>
          <span className="admin-card-value">{value}</span>
          <span className="admin-meta">{note}</span>
        </article>
      ))}
    </div>

    <div className="admin-grid admin-grid-cols-2" style={{ marginTop: 32 }}>
      <section className="admin-chart">
        <div>
          <h3 style={{ margin: 0 }}>Sales Overview</h3>
          <p className="admin-meta">Monthly gross revenue · $k</p>
        </div>
        <div className="admin-chart-grid">
          <div className="admin-chart-line" aria-hidden="true" />
        </div>
      </section>

      <section className="admin-chart admin-card-light">
        <div>
          <h3 style={{ margin: 0 }}>Category Distribution</h3>
          <p className="admin-meta">Share of revenue by category</p>
        </div>
        <div className="admin-chart-pie" aria-hidden="true" />
        <div className="admin-grid admin-grid-cols-2">
          {[
            { label: 'Women', value: '35%' },
            { label: 'Men', value: '25%' },
            { label: 'Accessories', value: '20%' },
            { label: 'Shoes', value: '20%' },
          ].map(({ label, value }) => (
            <div key={label}>
              <span className="admin-tag">{label}</span>
              <p className="admin-meta" style={{ marginTop: 8 }}>
                {value} of total sales
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>

    <section style={{ marginTop: 32 }}>
      <h3 style={{ marginBottom: 16 }}>Recent Orders</h3>
      <table className="admin-table">
        <thead>
          <tr>
            <th>Customer</th>
            <th>Total</th>
            <th>Status</th>
            <th>Date</th>
          </tr>
        </thead>
        <tbody>
          {[
            { customer: 'John Doe', total: '$234.50', status: 'Delivered', date: '2024-01-15' },
            { customer: 'Jane Smith', total: '$567.80', status: 'Pending', date: '2024-01-14' },
            { customer: 'Bob Wilson', total: '$123.45', status: 'Shipped', date: '2024-01-13' },
          ].map(({ customer, total, status, date }) => (
            <tr key={customer}>
              <td>{customer}</td>
              <td>{total}</td>
              <td>
                <span
                  className={`admin-status ${
                    status === 'Delivered'
                      ? 'admin-status-success'
                      : status === 'Pending'
                      ? 'admin-status-warning'
                      : 'admin-status-info'
                  }`}
                >
                  {status}
                </span>
              </td>
              <td>{date}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  </AdminLayout>
);

export default AdminDashboard;



