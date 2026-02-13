import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { jsPDF } from 'jspdf'
import 'jspdf-autotable'

export default function Invoices() {
  const [invoices, setInvoices] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')

  useEffect(() => {
    fetchInvoices()
  }, [])

  async function fetchInvoices() {
    try {
      const res = await fetch('/api/invoices', { credentials: 'include' })
      if (res.ok) {
        const data = await res.json()
        setInvoices(data)
      }
    } catch (error) {
      console.error('Failed to fetch invoices:', error)
    } finally {
      setLoading(false)
    }
  }

  async function handleDelete(id) {
    if (!confirm('Are you sure you want to delete this invoice?')) return
    
    try {
      const res = await fetch(`/api/invoices/${id}`, {
        method: 'DELETE',
        credentials: 'include'
      })

      if (res.ok) {
        fetchInvoices()
      }
    } catch (error) {
      console.error('Failed to delete invoice:', error)
    }
  }

  async function handleStatusChange(id, status) {
    try {
      const res = await fetch(`/api/invoices/${id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ status })
      })

      if (res.ok) {
        fetchInvoices()
      }
    } catch (error) {
      console.error('Failed to update status:', error)
    }
  }

  function generatePDF(invoice) {
    const doc = new jsPDF()
    
    // Header
    doc.setFontSize(20)
    doc.text('INVOICE', 20, 20)
    
    doc.setFontSize(12)
    doc.text(`Invoice #: ${invoice.invoice_number}`, 20, 40)
    doc.text(`Date: ${invoice.issue_date}`, 20, 50)
    doc.text(`Due Date: ${invoice.due_date}`, 20, 60)
    
    // Client info
    doc.text('Bill To:', 20, 80)
    doc.text(invoice.client?.name || 'N/A', 20, 90)
    doc.text(invoice.client?.address || '', 20, 100)
    doc.text(invoice.client?.email || '', 20, 110)
    
    // Items table
    const tableData = invoice.items?.map(item => [
      item.description,
      item.quantity,
      `$${item.unit_price.toFixed(2)}`,
      `$${item.amount.toFixed(2)}`
    ]) || []
    
    doc.autoTable({
      startY: 130,
      head: [['Description', 'Quantity', 'Unit Price', 'Amount']],
      body: tableData,
    })
    
    // Totals
    const finalY = doc.lastAutoTable.finalY + 10
    doc.text(`Subtotal: $${invoice.subtotal?.toFixed(2) || '0.00'}`, 140, finalY)
    doc.text(`Tax (${invoice.tax_rate}%): $${invoice.tax_amount?.toFixed(2) || '0.00'}`, 140, finalY + 10)
    doc.text(`Discount: $${invoice.discount?.toFixed(2) || '0.00'}`, 140, finalY + 20)
    doc.setFontSize(14)
    doc.text(`Total: $${invoice.total?.toFixed(2) || '0.00'}`, 140, finalY + 35)
    
    // Save
    doc.save(`${invoice.invoice_number}.pdf`)
  }

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount || 0)
  }

  const getStatusColor = (status) => {
    const colors = {
      PAID: 'bg-green-100 text-green-800',
      SENT: 'bg-blue-100 text-blue-800',
      DRAFT: 'bg-gray-100 text-gray-800',
      OVERDUE: 'bg-red-100 text-red-800',
      PARTIAL: 'bg-yellow-100 text-yellow-800'
    }
    return colors[status] || 'bg-gray-100 text-gray-800'
  }

  const filteredInvoices = filter === 'all' 
    ? invoices 
    : invoices.filter(inv => inv.status === filter)

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Invoices</h1>
          <p className="mt-1 text-sm text-gray-500">Manage your invoices</p>
        </div>
        <Link
          to="/invoices/new"
          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
        >
          Create Invoice
        </Link>
      </div>

      {/* Filter */}
      <div className="mb-6">
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500"
        >
          <option value="all">All Invoices</option>
          <option value="DRAFT">Draft</option>
          <option value="SENT">Sent</option>
          <option value="PAID">Paid</option>
          <option value="OVERDUE">Overdue</option>
          <option value="PARTIAL">Partial</option>
        </select>
      </div>

      {/* Invoices Table */}
      <div className="bg-white shadow rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Invoice #</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Client</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Amount</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Due Date</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredInvoices.map((invoice) => (
                <tr key={invoice.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {invoice.invoice_number}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {invoice.client?.name || 'N/A'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {formatCurrency(invoice.total)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusColor(invoice.status)}`}>
                      {invoice.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {invoice.due_date ? new Date(invoice.due_date).toLocaleDateString() : 'N/A'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <button
                      onClick={() => generatePDF(invoice)}
                      className="text-purple-600 hover:text-purple-900 mr-4"
                    >
                      PDF
                    </button>
                    <Link
                      to={`/invoices/${invoice.id}`}
                      className="text-blue-600 hover:text-blue-900 mr-4"
                    >
                      Edit
                    </Link>
                    <select
                      value={invoice.status}
                      onChange={(e) => handleStatusChange(invoice.id, e.target.value)}
                      className="text-gray-600 hover:text-gray-900 mr-4 text-sm border-none bg-transparent cursor-pointer"
                    >
                      <option value="DRAFT">Mark as Draft</option>
                      <option value="SENT">Mark as Sent</option>
                      <option value="PAID">Mark as Paid</option>
                      <option value="OVERDUE">Mark as Overdue</option>
                    </select>
                    <button
                      onClick={() => handleDelete(invoice.id)}
                      className="text-red-600 hover:text-red-900"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
              {filteredInvoices.length === 0 && (
                <tr>
                  <td colSpan="6" className="px-6 py-8 text-center text-sm text-gray-500">
                    No invoices yet. Click "Create Invoice" to generate your first invoice.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
