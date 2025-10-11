
import React, { useEffect, useState } from "react";

/* CONFIG */
const WHATSAPP_NUMBER = "+5491158382562";
const WHATSAPP_BASE = "https://wa.me/";
const ALIAS = "LBS.indu";
const ADMIN_PIN = "2580";

/* Load catalog from catalogo.json if exists, otherwise default */
async function loadCatalog(){
  try{
    const res = await fetch('/catalogo.json');
    if(!res.ok) throw new Error("no file");
    const data = await res.json();
    return data;
  }catch(e){
    return [
      { id: "p1", title: "Remera Oversize Street", price: 6500, sizes: ["S","M","L","XL"], img:"/src/assets/product1.jpg", description:"Remera deportiva oversize con estampado urbano."},
      { id: "p2", title: "Jogger Comfy Graffiti", price: 9800, sizes: ["S","M","L","XL"], img:"/src/assets/product2.jpg", description:"Jogger de algodón con detalle spray."},
      { id: "p3", title: "Canguro Urbano Reflect", price: 13500, sizes: ["S","M","L","XL"], img:"/src/assets/product3.jpg", description:"Canguro con reflejos para running urbano."}
    ]
  }
}

function useLocalStorage(key, initial){
  const [state, setState] = useState(() => {
    try{ const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : initial;}
    catch(e){ return initial }
  });
  useEffect(()=>{ localStorage.setItem(key, JSON.stringify(state)); }, [key, state]);
  return [state, setState];
}

export default function App(){
  const [products, setProducts] = useLocalStorage("lbs_products", []);
  const [cart, setCart] = useLocalStorage("lbs_cart", []);
  const [clients, setClients] = useLocalStorage("lbs_clients", []);
  const [chatMessages, setChatMessages] = useLocalStorage("lbs_chat", []);
  const [online, setOnline] = useState(true);
  const [showAdmin, setShowAdmin] = useState(false);
  const [adminUnlock, setAdminUnlock] = useState(false);
  const [musicPlaying, setMusicPlaying] = useState(false);

  useEffect(()=>{
    // load catalog.json on first run if localStorage empty
    (async ()=>{
      if(!products || products.length===0){
        const cat = await loadCatalog();
        setProducts(cat);
      }
    })();
  // eslint-disable-next-line
  }, []);

  function addToCart(product, size){
    setCart(c => [...c, { ...product, selectedSize: size }]);
    alert(`${product.title} agregado al carrito (talle ${size})`);
  }
  function total(){ return cart.reduce((s,p)=>s+Number(p.price||0),0); }

  function sendOrderToWhatsApp(buyer){
    if(cart.length===0){ alert("El carrito está vacío."); return; }
    const client = { id: Date.now(), name: buyer.name, phone: buyer.phone, address: buyer.address, createdAt: new Date().toISOString() };
    setClients(prev=>[client,...prev].slice(0,1000));
    const items = cart.map(p => `- ${p.title} (${p.selectedSize || "-"}) - $${p.price}`).join("%0A");
    const body = `Hola LBS Indumentaria 👕, tengo un pedido:%0A${items}%0A%0ATotal: $${total()}%0A%0ANombre: ${encodeURIComponent(buyer.name)}%0ATel: ${encodeURIComponent(buyer.phone)}%0ADireccion: ${encodeURIComponent(buyer.address)}%0AMetodo: Transferencia (alias ${ALIAS})%0A%0AGracias!`;
    const url = `${WHATSAPP_BASE}${WHATSAPP_NUMBER.replace(/\D/g,'')}?text=${body}`;
    window.open(url, "_blank");
    setCart([]);
  }

  function tryUnlockAdmin(pin){
    if(pin===ADMIN_PIN){ setAdminUnlock(true); alert("Panel desbloqueado"); }
    else alert("PIN incorrecto");
  }

  function handleSendChat(msg){
    const m = { id: Date.now(), text: msg, createdAt: new Date().toISOString() };
    setChatMessages(prev=>[...prev,m]);
    if(!online){
      const url = `${WHATSAPP_BASE}${WHATSAPP_NUMBER.replace(/\D/g,'')}?text=${encodeURIComponent(msg)}`;
      window.open(url, "_blank");
    }
  }

  function saveProduct(form){
    if(form.id){
      setProducts(prev => prev.map(p => p.id===form.id ? {...p,...form} : p));
    } else {
      setProducts(prev => [{ id: "p"+Date.now(), ...form }, ...prev]);
    }
  }
  function deleteProduct(id){
    if(!window.confirm("Eliminar producto?")) return;
    setProducts(prev => prev.filter(p=>p.id!==id));
  }

  const spotifyPlaylist = "https://open.spotify.com/embed/playlist/37i9dQZEVXbMMy2roB9myp";

  return (
    <div className="app-root">
      <header className="header">
        <div className="header-inner">
          <img src="/src/assets/logo.png" className="logo" alt="LBS Indumentaria" />
          <div>
            <h1 className="title">LBS Indumentaria</h1>
            <div className="alias">Alias: <strong>{ALIAS}</strong></div>
          </div>
        </div>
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
                    <select className="size-select" defaultValue={p.sizes?.[0]||""} id={`size-${p.id}`}>
                      {(p.sizes||[]).map(s=> <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div className="card-actions">
                    <button onClick={() => { const sel = document.getElementById(`size-${p.id}`).value; addToCart(p, sel); }} className="btn primary">Añadir</button>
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
            {cart.length===0 ? <p>Carrito vacío</p> : (
              <>
                <ul className="cart-list">
                  {cart.map((c,i)=> <li key={i}>{c.title} <span className="muted">({c.selectedSize})</span> - ${c.price} <button className="link" onClick={()=> setCart(prev=>prev.filter((_,idx)=>idx!==i))}>Eliminar</button></li>)}
                </ul>
                <div className="cart-total">Total: <strong>${total()}</strong></div>
                <OrderForm onSubmit={sendOrderToWhatsApp} />
              </>
            )}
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
            {!adminUnlock ? <AdminUnlock onTry={tryUnlockAdmin} /> : (
              <>
                <button className="btn" onClick={()=> setShowAdmin(s=>!s)}>{showAdmin ? "Cerrar editor" : "Abrir editor de catálogo"}</button>
                {showAdmin && <AdminEditor products={products} onSave={saveProduct} onDelete={deleteProduct} />}
                <div style={{marginTop:10}}>
                  <h4>Clientes registrados</h4>
                  <ul className="admin-list">
                    {clients.map(c => <li key={c.id}><strong>{c.name}</strong> — {c.phone} — {new Date(c.createdAt).toLocaleString()}</li>)}
                  </ul>
                </div>
              </>
            )}
          </div>

          <div className="music-panel">
            <h4>Musica - Top Argentina</h4>
            <p className="muted">Presioná "Activar ritmo LBS" para comenzar (reproducción requiere interacción del usuario).</p>
            <button className="btn primary" onClick={()=> setMusicPlaying(true)}>Activar ritmo LBS</button>
            {musicPlaying && <div style={{marginTop:8}}><iframe title="Spotify Top Argentina" src={spotifyPlaylist} width="100%" height="80" frameBorder="0" allow="encrypted-media"></iframe></div>}
          </div>
        </aside>
      </main>

      <footer className="footer">© {new Date().getFullYear()} LBS Indumentaria — Estilo urbano</footer>
    </div>
  )
}

/* Components */
function OrderForm({ onSubmit }){
  const [buyer, setBuyer] = useState({ name:"", phone:"", address:"" });
  return (
    <div className="order-form">
      <h4>Finalizar pedido</h4>
      <input placeholder="Nombre" value={buyer.name} onChange={e=>setBuyer({...buyer, name:e.target.value})} />
      <input placeholder="Teléfono" value={buyer.phone} onChange={e=>setBuyer({...buyer, phone:e.target.value})} />
      <input placeholder="Dirección" value={buyer.address} onChange={e=>setBuyer({...buyer, address:e.target.value})} />
      <div className="actions">
        <button className="btn primary" onClick={()=> onSubmit(buyer)}>Enviar pedido por WhatsApp</button>
      </div>
    </div>
  )
}

function ChatInput({ onSend }){
  const [text, setText] = useState("");
  return (
    <div className="chat-input">
      <input placeholder="Escribí tu mensaje..." value={text} onChange={e=>setText(e.target.value)} />
      <button className="btn" onClick={()=>{ if(text.trim()){ onSend(text.trim()); setText(""); } }}>Enviar</button>
    </div>
  )
}

function AdminUnlock({ onTry }){
  const [pin, setPin] = useState("");
  return (
    <div>
      <input placeholder="Ingresá PIN admin" value={pin} onChange={e=>setPin(e.target.value)} />
      <button className="btn primary" onClick={()=> onTry(pin) }>Desbloquear</button>
    </div>
  )
}

function AdminEditor({ products, onSave, onDelete }){
  const [form, setForm] = useState({ title:"", price:0, sizes:["S","M","L"], img:"/src/assets/product1.jpg", description:"" });
  function save(){ if(!form.title) return alert("Titulo requerido"); onSave(form); setForm({ title:"", price:0, sizes:["S","M","L"], img:"/src/assets/product1.jpg", description:"" }); }
  return (
    <div className="admin-editor">
      <h4>Agregar / editar producto</h4>
      <input placeholder="Titulo" value={form.title} onChange={e=>setForm({...form, title:e.target.value})} />
      <input placeholder="Precio" type="number" value={form.price} onChange={e=>setForm({...form, price:Number(e.target.value)})} />
      <input placeholder="Imagen (ruta)" value={form.img} onChange={e=>setForm({...form, img:e.target.value})} />
      <input placeholder="Talles (separados por coma)" value={form.sizes.join(",")} onChange={e=>setForm({...form, sizes: e.target.value.split(",").map(s=>s.trim()) })} />
      <textarea placeholder="Descripción" value={form.description} onChange={e=>setForm({...form, description:e.target.value})} />
      <div className="admin-actions">
        <button className="btn primary" onClick={save}>Guardar</button>
        <button className="btn" onClick={()=> onDelete(form.id)}>Eliminar (si está en edición)</button>
      </div>

      <h5>Productos actuales</h5>
      <ul className="admin-list">{products.map(p=> <li key={p.id}>{p.title} - ${p.price}</li>)}</ul>
    </div>
  )
}
