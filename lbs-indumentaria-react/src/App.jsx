
import React, { useEffect, useState } from "react";

/*
LBS Indumentaria - React (Vite)
Características incluidas:
- Paleta: negro / rojo / blanco
- Header con logo (reemplaza /src/assets/logo.png)
- Catálogo editable (guardado en localStorage)
- Carrito con formulario de datos de cliente
- Al confirmar pedido se abre WhatsApp con mensaje que incluye productos y datos
- Alias de pago visible: LBS.indu
- Chat interno simple + redirección a WhatsApp si el usuario desea continuar por WhatsApp
*/

const WHATSAPP_NUMBER = "+5491158382562"; // número que nos diste
const WHATSAPP_BASE = "https://wa.me/";
const ALIAS = "LBS.indu";

const defaultProducts = [
  { id: "p1", title: "Remera Oversize Street", price: 6500, sizes: ["S","M","L","XL"], img:"/src/assets/product1.jpg", description:"Remera deportiva oversize con estampado urbano."},
  { id: "p2", title: "Jogger Comfy Graffiti", price: 9800, sizes: ["S","M","L","XL"], img:"/src/assets/product2.jpg", description:"Jogger de algodón con detalle spray."},
  { id: "p3", title: "Canguro Urbano Reflect", price: 13500, sizes: ["S","M","L","XL"], img:"/src/assets/product3.jpg", description:"Canguro con reflejos para running urbano."}
];

function useLocalStorage(key, initial) {
  const [state, setState] = useState(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : initial;
    } catch (e) { return initial; }
  });
  useEffect(() => {
    localStorage.setItem(key, JSON.stringify(state));
  }, [key, state]);
  return [state, setState];
}

export default function App(){
  const [products, setProducts] = useLocalStorage("lbs_products", defaultProducts);
  const [cart, setCart] = useLocalStorage("lbs_cart", []);
  const [editing, setEditing] = useState(null);
  const [showAdmin, setShowAdmin] = useState(false);
  const [chatMessages, setChatMessages] = useLocalStorage("lbs_chat", []);
  const [online, setOnline] = useState(true); // simulate online status; user can toggle

  // add to cart
  function addToCart(product, size){
    setCart(c => [...c, { ...product, selectedSize: size }]);
    alert(`${product.title} agregado al carrito (talle ${size})`);
  }

  function total(){
    return cart.reduce((s,p) => s + Number(p.price||0), 0);
  }

  // send order to WhatsApp with products and buyer info
  function sendOrderToWhatsApp(buyer){
    if(cart.length === 0){ alert("El carrito está vacío."); return; }
    const items = cart.map(p => `- ${p.title} (${p.selectedSize || "-"}) x1 - $${p.price}`).join("%0A");
    const body = `Hola LBS Indumentaria 👕, tengo un pedido:%0A${items}%0A%0ATotal: $${total()}%0A%0ANombre: ${encodeURIComponent(buyer.name)}%0ATel: ${encodeURIComponent(buyer.phone)}%0ADireccion: ${encodeURIComponent(buyer.address)}%0AMetodo: Transferencia (alias ${ALIAS})%0A%0AGracias!`;
    const url = `${WHATSAPP_BASE}${WHATSAPP_NUMBER.replace(/\D/g,'')}?text=${body}`;
    window.open(url, "_blank");
  }

  function handleAddProduct(form){
    if(editing){
      setProducts(prev => prev.map(p => p.id === editing.id ? {...editing, ...form} : p));
      setEditing(null);
    } else {
      const id = "p" + Date.now();
      setProducts(prev => [...prev, { id, ...form }]);
    }
  }

  function handleDeleteProduct(id){
    if(!confirm("Eliminar producto?")) return;
    setProducts(prev => prev.filter(p => p.id !== id));
  }

  function handleSendChat(msg){
    const m = { id: Date.now(), text: msg, createdAt: new Date().toISOString() };
    setChatMessages(prev => [...prev, m]);
    // If offline, redirect to WhatsApp automatically
    if(!online){
      const url = `${WHATSAPP_BASE}${WHATSAPP_NUMBER.replace(/\D/g,'')}?text=${encodeURIComponent(msg)}`;
      window.open(url, "_blank");
    }
  }

  return (
    <div className="app-root">
      <header className="header">
        <div className="header-inner">
          <img src="/src/assets/logo.png" className="logo" alt="LBS Indumentaria" />
          <h1 className="title">LBS Indumentaria</h1>
        </div>
        <div className="alias">Alias: <strong>{ALIAS}</strong></div>
      </header>

      <main className="container">
        <section className="catalog">
          <h2>Catálogo</h2>
          <div className="grid">
            {products.map(p => (
              <article key={p.id} className="card">
                <img src={p.img} alt={p.title} className="card-img" />
                <div className="card-body">
                  <h3>{p.title}</h3>
                  <p className="desc">{p.description}</p>
                  <div className="price-row">
                    <div className="price">${p.price}</div>
                    <select className="size-select" defaultValue={p.sizes?.[0] || ""} id={`size-${p.id}`}>
                      {(p.sizes||[]).map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div className="card-actions">
                    <button onClick={() => {
                      const sel = document.getElementById(`size-${p.id}`).value;
                      addToCart(p, sel);
                    }} className="btn primary">Añadir</button>
                    <a className="btn whatsapp" href={`${WHATSAPP_BASE}${WHATSAPP_NUMBER.replace(/\D/g,'')}?text=${encodeURIComponent(`Hola LBS Indumentaria 👕, estoy interesado/a en el producto ${p.title}. ¿Está disponible?`)}`} target="_blank" rel="noreferrer">Consultar por WhatsApp</a>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        <aside className="sidebar">
          <div className="cart">
            <h3>Carrito</h3>
            {cart.length === 0 ? <p>Carrito vacío</p> :
              <>
                <ul className="cart-list">
                  {cart.map((c,i) => <li key={i}>{c.title} <span className="muted">({c.selectedSize})</span> - ${c.price} <button className="link" onClick={() => setCart(prev => prev.filter((_,idx)=>idx!==i))}>Eliminar</button></li>)}
                </ul>
                <div className="cart-total">Total: <strong>${total()}</strong></div>

                <OrderForm onSubmit={sendOrderToWhatsApp} />
              </>
            }
          </div>

          <div className="chat">
            <h3>Chat interno</h3>
            <div className="chat-box">
              {chatMessages.map(m => <div key={m.id} className="chat-msg">{m.text}<div className="time">{new Date(m.createdAt).toLocaleString()}</div></div>)}
            </div>
            <ChatInput onSend={handleSendChat} />
            <div className="online-toggle">
              <label><input type="checkbox" checked={online} onChange={e=>setOnline(e.target.checked)} /> Online</label>
              <small className="muted">Si estás offline, los mensajes irán a tu WhatsApp</small>
            </div>
          </div>

          <div className="admin-panel">
            <h3>Panel rápido (editar catálogo)</h3>
            <button className="btn" onClick={()=>{ setShowAdmin(s=>!s); setEditing(null); }}>Abrir / Cerrar</button>
            {showAdmin && <AdminEditor products={products} onSave={handleAddProduct} onEdit={(p)=>{ setEditing(p); setShowAdmin(true); }} onDelete={handleDeleteProduct} editing={editing} />}
          </div>
        </aside>
      </main>

      <footer className="footer">© {new Date().getFullYear()} LBS Indumentaria — Estilo urbano</footer>
    </div>
  )
}

/* Order form component */
function OrderForm({ onSubmit }){
  const [buyer, setBuyer] = useState({ name:"", phone:"", address:"" });
  return (
    <div className="order-form">
      <h4>Finalizar pedido</h4>
      <input placeholder="Nombre" value={buyer.name} onChange={e=>setBuyer({...buyer, name:e.target.value})} />
      <input placeholder="Teléfono" value={buyer.phone} onChange={e=>setBuyer({...buyer, phone:e.target.value})} />
      <input placeholder="Dirección" value={buyer.address} onChange={e=>setBuyer({...buyer, address:e.target.value})} />
      <div className="actions">
        <button className="btn primary" onClick={()=>onSubmit(buyer)}>Enviar pedido por WhatsApp</button>
      </div>
    </div>
  )
}

/* Chat input component */
function ChatInput({ onSend }){
  const [text, setText] = useState("");
  return (
    <div className="chat-input">
      <input placeholder="Escribí tu mensaje..." value={text} onChange={e=>setText(e.target.value)} />
      <button className="btn" onClick={()=>{ if(text.trim()){ onSend(text.trim()); setText(""); } }}>Enviar</button>
    </div>
  )
}

/* Admin editor component */
function AdminEditor({ products, onSave, onEdit, onDelete, editing }){
  const [form, setForm] = useState(editing || { title:"", price:0, sizes:["S","M","L"], img:"/src/assets/product1.jpg", description:"" });

  useEffect(()=>{ if(editing) setForm(editing); }, [editing]);

  return (
    <div className="admin-editor">
      <h4>{editing ? "Editar producto" : "Nuevo producto" }</h4>
      <input placeholder="Titulo" value={form.title} onChange={e=>setForm({...form, title:e.target.value})} />
      <input placeholder="Precio" type="number" value={form.price} onChange={e=>setForm({...form, price: Number(e.target.value) })} />
      <input placeholder="Imagen (ruta)" value={form.img} onChange={e=>setForm({...form, img:e.target.value})} />
      <input placeholder="Talles (separados por coma)" value={form.sizes.join(",")} onChange={e=>setForm({...form, sizes: e.target.value.split(",").map(s=>s.trim()) })} />
      <textarea placeholder="Descripción" value={form.description} onChange={e=>setForm({...form, description:e.target.value})} />
      <div className="admin-actions">
        <button className="btn primary" onClick={()=>{ if(!form.title) return alert("Titulo requerido"); onSave(form); setForm({ title:"", price:0, sizes:["S","M","L"], img:"/src/assets/product1.jpg", description:"" }); }}>Guardar</button>
        <button className="btn" onClick={()=>{ if(editing) onDelete(editing.id); }}>Eliminar</button>
      </div>

      <h5>Productos actuales</h5>
      <ul className="admin-list">
        {products.map(p=> <li key={p.id}>{p.title} - ${p.price} <button className="link" onClick={()=>onEdit(p)}>Editar</button> <button className="link" onClick={()=>onDelete(p.id)}>Borrar</button></li>)}
      </ul>
    </div>
  )
}
