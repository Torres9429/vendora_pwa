import { useCallback, useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { catalogoProductosApi, categoriasApi, marcasApi } from '../api/catalogos';
import { productosApi } from '../api/ventas';
import { useVendora } from '../context/VendoraContext';
import { useEnvio } from '../hooks/useEnvio';
import type { Categoria, Marca, Producto } from '../types';
import { formatMXN } from '../utils/format';
import { Campo, EstadoBadge, PieFormulario, botonFila } from './CatalogViews';
import { Modal, botonPrimario, inputClass } from './Modal';

export function ProductsView() {
  const { tienePermiso, mostrarToast, setActiveModule } = useVendora();
  const gestionar = tienePermiso('PRODUCTOS_GESTIONAR');
  const [productos, setProductos] = useState<Producto[] | null>(null);
  const [marcas, setMarcas] = useState<Marca[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [busqueda, setBusqueda] = useState('');
  const [filtroMarca, setFiltroMarca] = useState('');
  const [filtroCategoria, setFiltroCategoria] = useState('');
  const [filtroEstado, setFiltroEstado] = useState<'activos' | 'inactivos' | 'todos'>('activos');
  const [editando, setEditando] = useState<Producto | 'nuevo' | null>(null);

  // El cajero solo puede consultar el catalogo activo
  const cargar = useCallback(
    () =>
      (gestionar ? catalogoProductosApi.todos() : productosApi.activos())
        .then(({ result }) => setProductos(result))
        .catch((err: Error) => {
          mostrarToast(err.message, 'error');
          setProductos([]);
        }),
    [gestionar, mostrarToast],
  );

  useEffect(() => {
    cargar();
    if (gestionar) {
      marcasApi.todas().then(({ result }) => setMarcas(result)).catch(() => setMarcas([]));
      categoriasApi.todas().then(({ result }) => setCategorias(result)).catch(() => setCategorias([]));
    }
  }, [cargar, gestionar]);

  const filtrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return (productos ?? []).filter(
      (p) =>
        (!q || p.nombre.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q) || (p.codigoBarras ?? '').includes(q)) &&
        (!filtroMarca || p.marca.id === Number(filtroMarca)) &&
        (!filtroCategoria || p.categoria.id === Number(filtroCategoria)) &&
        (filtroEstado === 'todos' || p.estado === (filtroEstado === 'activos')),
    );
  }, [productos, busqueda, filtroMarca, filtroCategoria, filtroEstado]);

  // Opciones de filtro a partir de los productos (sirve tambien para el cajero)
  const marcasFiltro = useMemo(
    () => [...new Map((productos ?? []).map((p) => [p.marca.id, p.marca.nombre])).entries()].sort((a, b) => a[1].localeCompare(b[1])),
    [productos],
  );
  const categoriasFiltro = useMemo(
    () => [...new Map((productos ?? []).map((p) => [p.categoria.id, p.categoria.nombre])).entries()].sort((a, b) => a[1].localeCompare(b[1])),
    [productos],
  );

  const cambiarEstado = async (id: number) => {
    try {
      const { text } = await catalogoProductosApi.cambiarEstado(id);
      mostrarToast(text);
      cargar();
    } catch (err) {
      mostrarToast(err instanceof Error ? err.message : 'No se pudo cambiar el estado', 'error');
    }
  };

  const faltanCatalogos = gestionar && (marcas.every((m) => !m.estado) || categorias.every((c) => !c.estado));

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex flex-wrap items-center justify-between gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">Productos</h1>
          <p className="font-body text-body-md text-on-surface-variant">
            Catálogo multimarca con SKU, código de barras, precio público y existencias.
          </p>
        </div>
        {gestionar && (
          <button type="button" onClick={() => setEditando('nuevo')} disabled={faltanCatalogos} className={botonPrimario}>
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">add</span>
            <span>Nuevo producto</span>
          </button>
        )}
      </div>

      {faltanCatalogos && productos !== null && (
        <div className="rounded-md border border-warning bg-warning-container text-on-warning-container p-gutter-md font-body text-body-md">
          Para dar de alta productos necesitas al menos una marca y una categoría activas.{' '}
          <button type="button" onClick={() => setActiveModule(marcas.some((m) => m.estado) ? 'categorias' : 'marcas')}
            className="underline font-semibold cursor-pointer">
            Ir a {marcas.some((m) => m.estado) ? 'Categorías' : 'Marcas'}
          </button>
        </div>
      )}

      <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-md grid grid-cols-1 md:grid-cols-4 gap-3">
        <div className="relative md:col-span-1">
          <span className="material-symbols-outlined text-[18px] text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true">search</span>
          <input type="search" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} aria-label="Buscar producto"
            placeholder="SKU, nombre o código..." className={`${inputClass} w-full pl-9`} />
        </div>
        <select value={filtroMarca} onChange={(e) => setFiltroMarca(e.target.value)} aria-label="Filtrar por marca" className={inputClass}>
          <option value="">Todas las marcas</option>
          {marcasFiltro.map(([id, nombre]) => <option key={id} value={id}>{nombre}</option>)}
        </select>
        <select value={filtroCategoria} onChange={(e) => setFiltroCategoria(e.target.value)} aria-label="Filtrar por categoría" className={inputClass}>
          <option value="">Todas las categorías</option>
          {categoriasFiltro.map(([id, nombre]) => <option key={id} value={id}>{nombre}</option>)}
        </select>
        {gestionar && (
          <select value={filtroEstado} onChange={(e) => setFiltroEstado(e.target.value as typeof filtroEstado)}
            aria-label="Filtrar por estado" className={inputClass}>
            <option value="activos">Activos</option>
            <option value="inactivos">Inactivos</option>
            <option value="todos">Todos</option>
          </select>
        )}
      </div>

      <div className="bg-surface-container-lowest border border-outline-variant rounded-md overflow-x-auto">
        {productos === null ? (
          <p className="px-gutter-lg py-gutter-md font-body text-body-md text-on-surface-variant">Cargando productos…</p>
        ) : filtrados.length === 0 ? (
          <p className="px-gutter-lg py-gutter-md font-body text-body-md text-on-surface-variant">No hay productos que coincidan.</p>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-outline-variant bg-surface-container-low">
                <th className="px-gutter-lg py-3 font-label text-label-md text-on-surface-variant">SKU</th>
                <th className="px-gutter-md py-3 font-label text-label-md text-on-surface-variant">Producto</th>
                <th className="px-gutter-md py-3 font-label text-label-md text-on-surface-variant">Marca</th>
                <th className="px-gutter-md py-3 font-label text-label-md text-on-surface-variant">Categoría</th>
                <th className="px-gutter-md py-3 font-label text-label-md text-on-surface-variant text-right">Precio público</th>
                <th className="px-gutter-md py-3 font-label text-label-md text-on-surface-variant text-right">Stock</th>
                {gestionar && <th className="px-gutter-md py-3 font-label text-label-md text-on-surface-variant">Estado</th>}
                {gestionar && <th className="px-gutter-lg py-3 font-label text-label-md text-on-surface-variant text-right">Acciones</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {filtrados.map((p) => (
                <tr key={p.id} className={`hover:bg-surface-container-low/50 ${p.estado ? '' : 'opacity-60'}`}>
                  <td className="px-gutter-lg py-3">
                    <span className="font-mono text-mono-md font-semibold text-secondary">{p.sku}</span>
                    {p.codigoBarras && <span className="block font-mono text-body-sm text-on-surface-variant">{p.codigoBarras}</span>}
                  </td>
                  <td className="px-gutter-md py-3">
                    <div className="flex items-center gap-3">
                      {p.imagenUrl && (
                        <img src={p.imagenUrl} alt="" className="w-9 h-9 rounded object-cover border border-outline-variant shrink-0" />
                      )}
                      <span className="font-body text-body-md text-on-surface font-medium">{p.nombre}</span>
                    </div>
                  </td>
                  <td className="px-gutter-md py-3 font-body text-body-sm text-on-surface">{p.marca.nombre}</td>
                  <td className="px-gutter-md py-3 font-body text-body-sm text-on-surface-variant">{p.categoria.nombre}</td>
                  <td className="px-gutter-md py-3 text-right font-mono text-mono-md tabular-nums">{formatMXN(p.precio)}</td>
                  <td className={`px-gutter-md py-3 text-right font-mono text-mono-md font-semibold tabular-nums ${
                    p.stock === 0 ? 'text-error' : p.stock <= p.stockMinimo ? 'text-warning' : 'text-on-surface'}`}>
                    {p.stock}
                  </td>
                  {gestionar && <td className="px-gutter-md py-3"><EstadoBadge activo={p.estado} /></td>}
                  {gestionar && (
                    <td className="px-gutter-lg py-3 text-right whitespace-nowrap">
                      <button type="button" onClick={() => setEditando(p)} className={`${botonFila} mr-2`}>Editar</button>
                      <button type="button" onClick={() => cambiarEstado(p.id)} className={botonFila}>
                        {p.estado ? 'Desactivar' : 'Activar'}
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {editando && (
        <ModalProducto producto={editando === 'nuevo' ? null : editando} marcas={marcas} categorias={categorias}
          onCerrar={() => setEditando(null)} onGuardado={() => { setEditando(null); cargar(); }} />
      )}
    </div>
  );
}

function ModalProducto({ producto, marcas, categorias, onCerrar, onGuardado }: {
  producto: Producto | null; marcas: Marca[]; categorias: Categoria[]; onCerrar: () => void; onGuardado: () => void;
}) {
  // Solo se ofrecen marcas/categorias activas (y la actual del producto aunque este inactiva)
  const marcasOpc = marcas.filter((m) => m.estado || m.id === producto?.marca.id);
  const categoriasOpc = categorias.filter((c) => c.estado || c.id === producto?.categoria.id);

  const [sku, setSku] = useState(producto?.sku ?? '');
  const [codigoBarras, setCodigoBarras] = useState(producto?.codigoBarras ?? '');
  const [nombre, setNombre] = useState(producto?.nombre ?? '');
  const [descripcion, setDescripcion] = useState(producto?.descripcion ?? '');
  const [precio, setPrecio] = useState(producto ? String(producto.precio) : '');
  const [stockMinimo, setStockMinimo] = useState(producto ? String(producto.stockMinimo) : '1');
  const [imagenUrl, setImagenUrl] = useState(producto?.imagenUrl ?? '');
  const [marcaId, setMarcaId] = useState(producto?.marca.id ?? marcasOpc[0]?.id ?? 0);
  const [categoriaId, setCategoriaId] = useState(producto?.categoria.id ?? categoriasOpc[0]?.id ?? 0);
  const { errores, error, enviando, enviar } = useEnvio(onGuardado);

  const comision = marcas.find((m) => m.id === marcaId)?.porcentajeComision;
  const precioNum = Number(precio);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const datos = {
      sku: sku.trim().toUpperCase(), codigoBarras: codigoBarras.trim(), nombre: nombre.trim(), descripcion: descripcion.trim(),
      precio: precioNum, stockMinimo: Number(stockMinimo), imagenUrl: imagenUrl.trim(), marcaId, categoriaId,
    };
    enviar(() => (producto ? catalogoProductosApi.actualizar({ ...datos, id: producto.id }) : catalogoProductosApi.registrar(datos)));
  };

  return (
    <Modal titulo={producto ? 'Editar producto' : 'Alta de producto SKU'} subtitulo={producto?.sku} onCerrar={onCerrar} ancho="max-w-2xl">
      <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Campo id="prod-sku" etiqueta="SKU" error={errores.sku}>
            <input id="prod-sku" value={sku} onChange={(e) => setSku(e.target.value)} placeholder="LT-001"
              className={`${inputClass} font-mono uppercase`} />
          </Campo>
          <div className="sm:col-span-2">
            <Campo id="prod-cb" etiqueta="Código de barras (opcional)" error={errores.codigoBarras}>
              <input id="prod-cb" value={codigoBarras} inputMode="numeric" onChange={(e) => setCodigoBarras(e.target.value)}
                placeholder="Escanea o escribe el código" className={`${inputClass} font-mono`} />
            </Campo>
          </div>
        </div>
        <Campo id="prod-nombre" etiqueta="Nombre" error={errores.nombre}>
          <input id="prod-nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} className={inputClass} />
        </Campo>
        <Campo id="prod-desc" etiqueta="Descripción (opcional)" error={errores.descripcion}>
          <input id="prod-desc" value={descripcion} onChange={(e) => setDescripcion(e.target.value)} className={inputClass} />
        </Campo>
        <div className="grid grid-cols-2 gap-3">
          <Campo id="prod-marca" etiqueta="Marca" error={errores.marcaId}>
            <select id="prod-marca" value={marcaId} onChange={(e) => setMarcaId(Number(e.target.value))} className={inputClass}>
              {marcasOpc.map((m) => <option key={m.id} value={m.id}>{m.nombre}</option>)}
            </select>
          </Campo>
          <Campo id="prod-cat" etiqueta="Categoría" error={errores.categoriaId}>
            <select id="prod-cat" value={categoriaId} onChange={(e) => setCategoriaId(Number(e.target.value))} className={inputClass}>
              {categoriasOpc.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
            </select>
          </Campo>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Campo id="prod-precio" etiqueta="Precio público (MXN)" error={errores.precio}
            ayuda={comision !== undefined && precioNum > 0
              ? `Comisión ${comision}%: tienda ${formatMXN(precioNum * comision / 100)} · marca ${formatMXN(precioNum * (100 - comision) / 100)}`
              : undefined}>
            <input id="prod-precio" type="number" min={0.01} step="0.01" value={precio} onChange={(e) => setPrecio(e.target.value)}
              className={`${inputClass} font-mono`} />
          </Campo>
          <Campo id="prod-min" etiqueta="Stock mínimo" error={errores.stockMinimo} ayuda="Con este número o menos se marca como stock bajo.">
            <input id="prod-min" type="number" min={0} step="1" value={stockMinimo} onChange={(e) => setStockMinimo(e.target.value)}
              className={`${inputClass} font-mono`} />
          </Campo>
        </div>
        <Campo id="prod-img" etiqueta="URL de imagen (opcional)" error={errores.imagenUrl}>
          <input id="prod-img" type="url" value={imagenUrl} onChange={(e) => setImagenUrl(e.target.value)} placeholder="https://…" className={inputClass} />
        </Campo>
        {!producto && (
          <p className="font-body text-body-sm text-on-surface-variant">
            El producto se crea con stock 0. Registra la mercancía recibida en Inventario → Entrada.
          </p>
        )}
        <PieFormulario onCerrar={onCerrar} enviando={enviando} error={error} texto={producto ? 'Guardar cambios' : 'Registrar producto'} />
      </form>
    </Modal>
  );
}
