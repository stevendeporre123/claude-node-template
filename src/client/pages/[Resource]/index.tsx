// src/client/pages/[Resource]/index.tsx
// Template — replace "Product" / "product" / "products" throughout.

import { useEffect, useRef, useState } from 'react';
import { Modal } from '../../components/Modal';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { ProductForm } from './Form';
import { api } from '../../lib/api';
import { toast } from '../../lib/toast';

declare const feather: { replace: () => void };
declare const $: any; // jQuery / DataTables (loaded via CDN)

interface Product {
  id: number;
  name: string;
  // ... other fields
  createdAt: string;
}

export default function ProductsPage() {
  const tableRef = useRef<HTMLTableElement>(null);
  const dtRef    = useRef<any>(null);

  const [data, setData]             = useState<Product[]>([]);
  const [modalOpen, setModalOpen]   = useState(false);
  const [editing, setEditing]       = useState<Product | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);

  // Load data and (re)init DataTable
  async function load() {
    const res = await api.get<Product[]>('/products');
    setData(res.data);
  }

  useEffect(() => { load(); }, []);

  useEffect(() => {
    if (!tableRef.current || data.length === 0) return;

    if (dtRef.current) {
      dtRef.current.destroy();
    }

    dtRef.current = $(tableRef.current).DataTable({
      pageLength: 25,
      order: [[0, 'desc']],
      columnDefs: [{ orderable: false, targets: -1 }], // disable sort on actions col
    });

    feather.replace();
  }, [data]);

  function openCreate() {
    setEditing(null);
    setModalOpen(true);
  }

  function openEdit(item: Product) {
    setEditing(item);
    setModalOpen(true);
  }

  function handleSaved() {
    setModalOpen(false);
    toast.success(editing ? 'Product updated' : 'Product created');
    load();
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    try {
      await api.delete(`/products/${deleteTarget.id}`);
      toast.success('Product deleted');
      setDeleteTarget(null);
      load();
    } catch {
      // toast shown by api wrapper
    }
  }

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Products</h1>
        <button
          onClick={openCreate}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 transition-colors"
        >
          <i data-feather="plus" className="w-4 h-4" />
          Add Product
        </button>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto p-4">
          <table ref={tableRef} className="w-full text-sm">
            <thead>
              <tr className="text-left text-gray-500 border-b">
                <th className="pb-3 pr-4">ID</th>
                <th className="pb-3 pr-4">Name</th>
                <th className="pb-3 pr-4">Created</th>
                <th className="pb-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {data.map((item) => (
                <tr key={item.id} className="border-b last:border-0 hover:bg-gray-50">
                  <td className="py-3 pr-4 text-gray-400">{item.id}</td>
                  <td className="py-3 pr-4 font-medium text-gray-900">{item.name}</td>
                  <td className="py-3 pr-4 text-gray-500">
                    {new Date(item.createdAt).toLocaleDateString()}
                  </td>
                  <td className="py-3">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => openEdit(item)}
                        className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded transition-colors"
                        title="Edit"
                      >
                        <i data-feather="edit-2" className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setDeleteTarget(item)}
                        className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                        title="Delete"
                      >
                        <i data-feather="trash-2" className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Modal */}
      <Modal
        isOpen={modalOpen}
        title={editing ? 'Edit Product' : 'New Product'}
        onClose={() => setModalOpen(false)}
      >
        <ProductForm
          initial={editing}
          onSaved={handleSaved}
          onCancel={() => setModalOpen(false)}
        />
      </Modal>

      {/* Delete Confirm */}
      <ConfirmDialog
        isOpen={!!deleteTarget}
        title="Delete Product"
        message={`Are you sure you want to delete "${deleteTarget?.name}"? This cannot be undone.`}
        confirmLabel="Delete"
        destructive
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
