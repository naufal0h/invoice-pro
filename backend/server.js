const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');

const app = express();
const PORT = 5000;
const JWT_SECRET = 'invoice-pro-secret-key-2024';

// Middleware
app.use(cors({
  origin: 'http://localhost:5173',
  credentials: true
}));
app.use(express.json());
app.use(cookieParser());

// In-memory database
const db = {
  organizations: [],
  users: [],
  organizationMembers: [],
  clients: [],
  invoices: [],
  invoiceItems: [],
  payments: []
};

// Initialize demo data
function initDemoData() {
  // Create demo organization
  const orgId = uuidv4();
  db.organizations.push({
    id: orgId,
    name: 'Demo Company',
    created_at: new Date().toISOString()
  });

  // Create demo user
  const userId = uuidv4();
  const hashedPassword = bcrypt.hashSync('password123', 10);
  db.users.push({
    id: userId,
    email: 'demo@invoicepro.com',
    password: hashedPassword,
    name: 'Demo User',
    created_at: new Date().toISOString()
  });

  // Create organization member
  db.organizationMembers.push({
    id: uuidv4(),
    organization_id: orgId,
    user_id: userId,
    role: 'OWNER',
    created_at: new Date().toISOString()
  });

  // Create demo clients
  const client1Id = uuidv4();
  const client2Id = uuidv4();
  db.clients.push(
    {
      id: client1Id,
      organization_id: orgId,
      name: 'Acme Corporation',
      email: 'billing@acme.com',
      phone: '+1 555-0100',
      address: '123 Business St, New York, NY 10001',
      tax_id: 'TAX-123456',
      created_at: new Date().toISOString(),
      deleted_at: null
    },
    {
      id: client2Id,
      organization_id: orgId,
      name: 'TechStart Inc',
      email: 'accounts@techstart.io',
      phone: '+1 555-0200',
      address: '456 Innovation Ave, San Francisco, CA 94105',
      tax_id: 'TAX-789012',
      created_at: new Date().toISOString(),
      deleted_at: null
    }
  );

  // Create demo invoices
  const invoice1Id = uuidv4();
  const invoice2Id = uuidv4();
  db.invoices.push(
    {
      id: invoice1Id,
      organization_id: orgId,
      client_id: client1Id,
      invoice_number: 'INV-2024-001',
      status: 'PAID',
      issue_date: '2024-01-15',
      due_date: '2024-02-15',
      subtotal: 1500,
      tax_rate: 10,
      tax_amount: 150,
      discount: 0,
      total: 1650,
      notes: 'Thank you for your business!',
      created_at: new Date().toISOString(),
      deleted_at: null
    },
    {
      id: invoice2Id,
      organization_id: orgId,
      client_id: client2Id,
      invoice_number: 'INV-2024-002',
      status: 'SENT',
      issue_date: '2024-01-20',
      due_date: '2024-02-20',
      subtotal: 2500,
      tax_rate: 10,
      tax_amount: 250,
      discount: 100,
      total: 2650,
      notes: 'Payment due within 30 days',
      created_at: new Date().toISOString(),
      deleted_at: null
    }
  );

  // Create invoice items
  db.invoiceItems.push(
    { id: uuidv4(), invoice_id: invoice1Id, description: 'Web Development Services', quantity: 10, unit_price: 100, amount: 1000 },
    { id: uuidv4(), invoice_id: invoice1Id, description: 'UI/UX Design', quantity: 5, unit_price: 100, amount: 500 },
    { id: uuidv4(), invoice_id: invoice2Id, description: 'Consulting Services', quantity: 20, unit_price: 100, amount: 2000 },
    { id: uuidv4(), invoice_id: invoice2Id, description: 'Server Setup', quantity: 1, unit_price: 500, amount: 500 }
  );

  // Create demo payments
  db.payments.push(
    {
      id: uuidv4(),
      organization_id: orgId,
      invoice_id: invoice1Id,
      amount: 1650,
      payment_date: '2024-02-10',
      payment_method: 'BANK_TRANSFER',
      reference: 'PAY-001',
      notes: 'Full payment received',
      created_at: new Date().toISOString()
    }
  );

  console.log('Demo data initialized');
}

initDemoData();

// Auth Middleware
function authenticateToken(req, res, next) {
  const token = req.cookies.token;
  if (!token) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(403).json({ error: 'Invalid token' });
  }
}

// Get user organization
function getUserOrganization(userId) {
  const member = db.organizationMembers.find(m => m.user_id === userId);
  if (!member) return null;
  return member.organization_id;
}

// ==================== AUTH ROUTES ====================

// Register
app.post('/api/auth/register', async (req, res) => {
  try {
    const { email, password, name, organizationName } = req.body;

    // Check if user exists
    if (db.users.find(u => u.email === email)) {
      return res.status(400).json({ error: 'Email already registered' });
    }

    // Create organization
    const orgId = uuidv4();
    db.organizations.push({
      id: orgId,
      name: organizationName || 'My Company',
      created_at: new Date().toISOString()
    });

    // Create user
    const userId = uuidv4();
    const hashedPassword = await bcrypt.hash(password, 10);
    db.users.push({
      id: userId,
      email,
      password: hashedPassword,
      name,
      created_at: new Date().toISOString()
    });

    // Create organization member
    db.organizationMembers.push({
      id: uuidv4(),
      organization_id: orgId,
      user_id: userId,
      role: 'OWNER',
      created_at: new Date().toISOString()
    });

    // Generate token
    const token = jwt.sign({ userId, organizationId: orgId }, JWT_SECRET, { expiresIn: '7d' });
    
    res.cookie('token', token, { httpOnly: true, maxAge: 7 * 24 * 60 * 60 * 1000 });
    res.json({ 
      user: { id: userId, email, name, role: 'OWNER' },
      organization: { id: orgId, name: organizationName }
    });
  } catch (error) {
    res.status(500).json({ error: 'Registration failed' });
  }
});

// Login
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = db.users.find(u => u.email === email);
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const orgId = getUserOrganization(user.id);
    const member = db.organizationMembers.find(m => m.user_id === user.id);
    
    const token = jwt.sign({ userId: user.id, organizationId: orgId }, JWT_SECRET, { expiresIn: '7d' });
    
    res.cookie('token', token, { httpOnly: true, maxAge: 7 * 24 * 60 * 60 * 1000 });
    res.json({ 
      user: { id: user.id, email: user.email, name: user.name, role: member?.role },
      organization: db.organizations.find(o => o.id === orgId)
    });
  } catch (error) {
    res.status(500).json({ error: 'Login failed' });
  }
});

// Logout
app.post('/api/auth/logout', (req, res) => {
  res.clearCookie('token');
  res.json({ message: 'Logged out successfully' });
});

// Get current user
app.get('/api/auth/me', authenticateToken, (req, res) => {
  const user = db.users.find(u => u.id === req.user.userId);
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  const orgId = getUserOrganization(user.id);
  const member = db.organizationMembers.find(m => m.user_id === user.id);
  const organization = db.organizations.find(o => o.id === orgId);

  res.json({ 
    user: { id: user.id, email: user.email, name: user.name, role: member?.role },
    organization
  });
});

// ==================== CLIENTS ROUTES ====================

// Get all clients
app.get('/api/clients', authenticateToken, (req, res) => {
  const orgId = req.user.organizationId;
  const clients = db.clients.filter(c => c.organization_id === orgId && !c.deleted_at);
  res.json(clients);
});

// Create client
app.post('/api/clients', authenticateToken, (req, res) => {
  const orgId = req.user.organizationId;
  const { name, email, phone, address, tax_id } = req.body;

  const client = {
    id: uuidv4(),
    organization_id: orgId,
    name,
    email,
    phone,
    address,
    tax_id,
    created_at: new Date().toISOString(),
    deleted_at: null
  };

  db.clients.push(client);
  res.status(201).json(client);
});

// Update client
app.put('/api/clients/:id', authenticateToken, (req, res) => {
  const orgId = req.user.organizationId;
  const { id } = req.params;
  const { name, email, phone, address, tax_id } = req.body;

  const clientIndex = db.clients.findIndex(c => c.id === id && c.organization_id === orgId);
  if (clientIndex === -1) {
    return res.status(404).json({ error: 'Client not found' });
  }

  db.clients[clientIndex] = { ...db.clients[clientIndex], name, email, phone, address, tax_id };
  res.json(db.clients[clientIndex]);
});

// Delete client (soft delete)
app.delete('/api/clients/:id', authenticateToken, (req, res) => {
  const orgId = req.user.organizationId;
  const { id } = req.params;

  const clientIndex = db.clients.findIndex(c => c.id === id && c.organization_id === orgId);
  if (clientIndex === -1) {
    return res.status(404).json({ error: 'Client not found' });
  }

  db.clients[clientIndex].deleted_at = new Date().toISOString();
  res.json({ message: 'Client deleted successfully' });
});

// ==================== INVOICES ROUTES ====================

// Get all invoices
app.get('/api/invoices', authenticateToken, (req, res) => {
  const orgId = req.user.organizationId;
  const invoices = db.invoices
    .filter(i => i.organization_id === orgId && !i.deleted_at)
    .map(invoice => {
      const client = db.clients.find(c => c.id === invoice.client_id);
      const items = db.invoiceItems.filter(i => i.invoice_id === invoice.id);
      const payments = db.payments.filter(p => p.invoice_id === invoice.id);
      const totalPaid = payments.reduce((sum, p) => sum + p.amount, 0);
      return { ...invoice, client, items, totalPaid };
    });
  res.json(invoices);
});

// Get single invoice
app.get('/api/invoices/:id', authenticateToken, (req, res) => {
  const orgId = req.user.organizationId;
  const { id } = req.params;

  const invoice = db.invoices.find(i => i.id === id && i.organization_id === orgId);
  if (!invoice) {
    return res.status(404).json({ error: 'Invoice not found' });
  }

  const client = db.clients.find(c => c.id === invoice.client_id);
  const items = db.invoiceItems.filter(i => i.invoice_id === invoice.id);
  const payments = db.payments.filter(p => p.invoice_id === invoice.id);

  res.json({ ...invoice, client, items, payments });
});

// Create invoice
app.post('/api/invoices', authenticateToken, (req, res) => {
  const orgId = req.user.organizationId;
  const { client_id, invoice_number, issue_date, due_date, items, tax_rate = 0, discount = 0, notes } = req.body;

  // Calculate totals
  const subtotal = items.reduce((sum, item) => sum + (item.quantity * item.unit_price), 0);
  const taxAmount = subtotal * (tax_rate / 100);
  const total = subtotal + taxAmount - discount;

  // Generate invoice number if not provided
  const invNumber = invoice_number || `INV-${new Date().getFullYear()}-${String(db.invoices.length + 1).padStart(3, '0')}`;

  const invoice = {
    id: uuidv4(),
    organization_id: orgId,
    client_id,
    invoice_number: invNumber,
    status: 'DRAFT',
    issue_date,
    due_date,
    subtotal,
    tax_rate,
    tax_amount: taxAmount,
    discount,
    total,
    notes,
    created_at: new Date().toISOString(),
    deleted_at: null
  };

  db.invoices.push(invoice);

  // Add invoice items
  const invoiceItems = items.map(item => ({
    id: uuidv4(),
    invoice_id: invoice.id,
    description: item.description,
    quantity: item.quantity,
    unit_price: item.unit_price,
    amount: item.quantity * item.unit_price
  }));

  db.invoiceItems.push(...invoiceItems);

  res.status(201).json({ ...invoice, items: invoiceItems });
});

// Update invoice
app.put('/api/invoices/:id', authenticateToken, (req, res) => {
  const orgId = req.user.organizationId;
  const { id } = req.params;
  const { client_id, invoice_number, status, issue_date, due_date, items, tax_rate, discount, notes } = req.body;

  const invoiceIndex = db.invoices.findIndex(i => i.id === id && i.organization_id === orgId);
  if (invoiceIndex === -1) {
    return res.status(404).json({ error: 'Invoice not found' });
  }

  // Calculate totals
  const subtotal = items.reduce((sum, item) => sum + (item.quantity * item.unit_price), 0);
  const taxAmount = subtotal * (tax_rate / 100);
  const total = subtotal + taxAmount - discount;

  db.invoices[invoiceIndex] = {
    ...db.invoices[invoiceIndex],
    client_id,
    invoice_number,
    status,
    issue_date,
    due_date,
    subtotal,
    tax_rate,
    tax_amount: taxAmount,
    discount,
    total,
    notes
  };

  // Update items
  db.invoiceItems = db.invoiceItems.filter(i => i.invoice_id !== id);
  const invoiceItems = items.map(item => ({
    id: uuidv4(),
    invoice_id: id,
    description: item.description,
    quantity: item.quantity,
    unit_price: item.unit_price,
    amount: item.quantity * item.unit_price
  }));
  db.invoiceItems.push(...invoiceItems);

  res.json({ ...db.invoices[invoiceIndex], items: invoiceItems });
});

// Delete invoice (soft delete)
app.delete('/api/invoices/:id', authenticateToken, (req, res) => {
  const orgId = req.user.organizationId;
  const { id } = req.params;

  const invoiceIndex = db.invoices.findIndex(i => i.id === id && i.organization_id === orgId);
  if (invoiceIndex === -1) {
    return res.status(404).json({ error: 'Invoice not found' });
  }

  db.invoices[invoiceIndex].deleted_at = new Date().toISOString();
  res.json({ message: 'Invoice deleted successfully' });
});

// Update invoice status
app.patch('/api/invoices/:id/status', authenticateToken, (req, res) => {
  const orgId = req.user.organizationId;
  const { id } = req.params;
  const { status } = req.body;

  const invoiceIndex = db.invoices.findIndex(i => i.id === id && i.organization_id === orgId);
  if (invoiceIndex === -1) {
    return res.status(404).json({ error: 'Invoice not found' });
  }

  db.invoices[invoiceIndex].status = status;
  res.json(db.invoices[invoiceIndex]);
});

// ==================== PAYMENTS ROUTES ====================

// Get all payments
app.get('/api/payments', authenticateToken, (req, res) => {
  const orgId = req.user.organizationId;
  const payments = db.payments
    .filter(p => p.organization_id === orgId)
    .map(payment => {
      const invoice = db.invoices.find(i => i.id === payment.invoice_id);
      return { ...payment, invoice };
    });
  res.json(payments);
});

// Create payment
app.post('/api/payments', authenticateToken, (req, res) => {
  const orgId = req.user.organizationId;
  const { invoice_id, amount, payment_date, payment_method, reference, notes } = req.body;

  const payment = {
    id: uuidv4(),
    organization_id: orgId,
    invoice_id,
    amount,
    payment_date,
    payment_method,
    reference,
    notes,
    created_at: new Date().toISOString()
  };

  db.payments.push(payment);

  // Update invoice status based on payments
  const invoice = db.invoices.find(i => i.id === invoice_id);
  if (invoice) {
    const totalPaid = db.payments
      .filter(p => p.invoice_id === invoice_id)
      .reduce((sum, p) => sum + p.amount, 0);

    if (totalPaid >= invoice.total) {
      invoice.status = 'PAID';
    } else if (totalPaid > 0) {
      invoice.status = 'PARTIAL';
    }
  }

  res.status(201).json(payment);
});

// ==================== DASHBOARD ROUTES ====================

// Get dashboard analytics
app.get('/api/dashboard', authenticateToken, (req, res) => {
  const orgId = req.user.organizationId;
  const currentMonth = new Date().getMonth();
  const currentYear = new Date().getFullYear();

  // Total invoices
  const invoices = db.invoices.filter(i => i.organization_id === orgId && !i.deleted_at);
  
  // Paid vs unpaid
  const paidInvoices = invoices.filter(i => i.status === 'PAID');
  const unpaidInvoices = invoices.filter(i => i.status !== 'PAID');
  
  // Revenue (total paid)
  const totalRevenue = paidInvoices.reduce((sum, i) => sum + i.total, 0);
  
  // Outstanding
  const outstanding = unpaidInvoices.reduce((sum, i) => sum + i.total, 0);
  
  // Monthly revenue
  const monthlyRevenue = paidInvoices
    .filter(i => {
      const date = new Date(i.created_at);
      return date.getMonth() === currentMonth && date.getFullYear() === currentYear;
    })
    .reduce((sum, i) => sum + i.total, 0);

  // Total clients
  const totalClients = db.clients.filter(c => c.organization_id === orgId && !c.deleted_at).length;

  // Recent invoices
  const recentInvoices = invoices
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .slice(0, 5)
    .map(invoice => {
      const client = db.clients.find(c => c.id === invoice.client_id);
      return { ...invoice, client };
    });

  // Status breakdown
  const statusBreakdown = {
    DRAFT: invoices.filter(i => i.status === 'DRAFT').length,
    SENT: invoices.filter(i => i.status === 'SENT').length,
    PAID: invoices.filter(i => i.status === 'PAID').length,
    OVERDUE: invoices.filter(i => i.status === 'OVERDUE').length,
    PARTIAL: invoices.filter(i => i.status === 'PARTIAL').length
  };

  res.json({
    totalInvoices: invoices.length,
    totalClients,
    totalRevenue,
    outstanding,
    monthlyRevenue,
    paidCount: paidInvoices.length,
    unpaidCount: unpaidInvoices.length,
    recentInvoices,
    statusBreakdown
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`InvoicePro API running on http://localhost:${PORT}`);
});
