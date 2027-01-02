import { useCallback, useEffect, useRef, useState } from 'react';
import { api, money } from './api.js';

const EMPTY = { name: '', size: '', category: '', description: '', nameRu: '', nameEn: '', descriptionRu: '', descriptionEn: '', imageUrl: '', oldPrice: '', newPrice: '' };

function ProductForm({ product, categories, onClose, onSaved }) {
  const [form, setForm] = useState({ ...product, oldPrice: product.oldPrice ?? '' });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const dialog = useRef(null);
  useEffect(() => dialog.current.showModal(), []);

  const field = (key) => ({
    value: form[key],
    onChange: (e) => setForm({ ...form, [key]: e.target.value }),
  });

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    const body = {
      ...form,
      newPrice: Number(form.newPrice),
      oldPrice: form.oldPrice === '' ? null : Number(form.oldPrice),
    };
    try {
      if (product.id) await api(`/products/${product.id}`, 'PUT', body);
      else await api('/products', 'POST', body);
      onSaved();
    } catch (e) {
      setError(e.message);
      setSaving(false);
    }
  };

  return (
    <dialog ref={dialog} onClose={onClose}>
      <form onSubmit={save}>
        <h2>{product.id ? 'Mahsulotni tahrirlash' : "Yangi mahsulot"}</h2>
        <label>Nomi, o'zbekcha<input required maxLength={80} {...field('name')} /></label>
        <label>
          O'lchami (ixtiyoriy, masalan 38 sm yoki 8 dona)
          <input maxLength={20} {...field('size')} />
        </label>
        <label>
          Kategoriya
          <input required maxLength={40} list="categories" {...field('category')} />
          <datalist id="categories">{categories.map((c) => <option key={c} value={c} />)}</datalist>
        </label>
        <label>
          Tarkibi, o'zbekcha (ixtiyoriy, vergul bilan ajrating)
          <textarea rows={3} maxLength={500} {...field('description')} />
        </label>
        <div className="row">
          <label>Nomi, ruscha<input maxLength={80} {...field('nameRu')} /></label>
          <label>Nomi, inglizcha<input maxLength={80} {...field('nameEn')} /></label>
        </div>
        <label>Tarkibi, ruscha<textarea rows={2} maxLength={500} {...field('descriptionRu')} /></label>
        <label>Tarkibi, inglizcha<textarea rows={2} maxLength={500} {...field('descriptionEn')} /></label>
        <p className="muted">Tarjima bo'sh qolsa, mijozga o'zbekchasi ko'rinadi.</p>
        <label>Rasm manzili (https://…)<input required maxLength={1000} {...field('imageUrl')} /></label>
        <div className="row">
          <label>Yangi narx<input required type="number" min="0" step="1" {...field('newPrice')} /></label>
          <label>Eski narx (ixtiyoriy)<input type="number" min="0" step="1" {...field('oldPrice')} /></label>
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        <div className="row end">
          <button type="button" onClick={() => dialog.current.close()}>Bekor qilish</button>
          <button className="primary" disabled={saving}>Saqlash</button>
        </div>
      </form>
    </dialog>
  );
}

export default function Products() {
  const [products, setProducts] = useState(null);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setProducts(await api('/products'));
      setError('');
    } catch (e) {
      setError(e.message);
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  const remove = async (id) => {
    setDeleting(null);
    try {
      await api(`/products/${id}`, 'DELETE');
      await load();
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <>
      <div className="head">
        <h1>Mahsulotlar</h1>
        <button className="primary" onClick={() => setEditing(EMPTY)}>Yangi mahsulot</button>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {products?.length === 0 && <p className="muted">Menyu bo'sh. Birinchi mahsulotni qo'shing.</p>}
      {products?.length > 0 && (
        <div className="scroll">
          <table>
            <thead>
              <tr><th>Rasm</th><th>Nomi</th><th>Kategoriya</th><th>Tarkibi</th><th>Eski narx</th><th>Yangi narx</th><th /></tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id}>
                  <td><img src={p.imageUrl} alt="" loading="lazy" /></td>
                  <td><b>{p.name}</b>{p.size && <div className="muted">{p.size}</div>}</td>
                  <td>{p.category}</td>
                  <td className="muted">{p.description}</td>
                  <td className="nowrap">{p.oldPrice != null && <s>{money(p.oldPrice)}</s>}</td>
                  <td className="nowrap sale">{money(p.newPrice)}</td>
                  <td className="nowrap">
                    {deleting === p.id ? (
                      <>
                        <button className="danger" onClick={() => remove(p.id)}>Ha, o'chirilsin</button>{' '}
                        <button onClick={() => setDeleting(null)}>Yo'q</button>
                      </>
                    ) : (
                      <>
                        <button onClick={() => setEditing(p)}>Tahrirlash</button>{' '}
                        <button onClick={() => setDeleting(p.id)}>O'chirish</button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {editing && (
        <ProductForm
          product={editing}
          categories={[...new Set(products?.map((p) => p.category))]}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            load();
          }}
        />
      )}
    </>
  );
}
