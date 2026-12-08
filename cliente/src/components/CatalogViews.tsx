import { useCallback, useEffect, useMemo, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { catalogoProductosApi, categoriasApi, marcasApi } from '../api/catalogos';
import { useVendora } from '../context/VendoraContext';
import { useEnvio } from '../hooks/useEnvio';
import type { Categoria, Marca, Producto } from '../types';
import { Modal, botonPrimario, inputClass } from './Modal';

// ---------------------------------------------------------------------------
// Piezas compartidas por los catalogos
// ---------------------------------------------------------------------------

export function EstadoBadge({ activo, femenino = false }: { activo: boolean; femenino?: boolean }) {
  return (
    <span className={`inline-flex px-2.5 py-1 rounded-full font-label text-label-sm ${
      activo ? 'bg-success-container text-on-success-container' : 'bg-surface-container text-on-surface-variant'}`}>
      {activo ? (femenino ? 'Activa' : 'Activo') : femenino ? 'Inactiva' : 'Inactivo'}
    </span>
  );
}

export const botonFila =
  'min-h-[34px] px-3 rounded border border-outline-variant hover:bg-surface-container-low font-label text-label-sm text-on-surface cursor-pointer';

export function Campo({ id, etiqueta, error, children, ayuda }: {
  id: string; etiqueta: string; error?: string; children: ReactNode; ayuda?: string;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="font-label text-label-md text-on-surface">{etiqueta}</label>
      {children}
      {ayuda && <p className="font-body text-body-sm text-on-surface-variant">{ayuda}</p>}
      {error && <p className="font-body text-body-sm text-error">{error}</p>}
    </div>
  );
}

export function PieFormulario({ onCerrar, enviando, texto, error }: {
  onCerrar: () => void; enviando: boolean; texto: string; error: string;
}) {
  return (
    <>
      {error && <p role="alert" className="font-body text-body-sm text-error">{error}</p>}
      <div className="flex justify-end gap-2 pt-2">
        <button type="button" onClick={onCerrar}
          className="min-h-[42px] px-4 rounded border border-outline-variant font-label text-label-md cursor-pointer">
          Cancelar
        </button>
        <button type="submit" disabled={enviando}
          className="min-h-[42px] px-4 rounded bg-primary text-on-primary font-label text-label-md cursor-pointer disabled:opacity-40">
          {enviando ? 'Guardando…' : texto}
        </button>
      </div>
    </>
  );
}

// Lista generica: carga, recarga y alterna estado
function useCatalogo<T extends { id: number }>(
  listar: () => Promise<{ result: T[] }>,
  alternar: (id: number) => Promise<{ text: string }>,
) {
  const { mostrarToast } = useVendora();
  const [items, setItems] = useState<T[] | null>(null);

  const cargar = useCallback(
    () =>
      listar()
        .then(({ result }) => setItems(result))
        .catch((err: Error) => {
          mostrarToast(err.message, 'error');
          setItems([]);
        }),
    [listar, mostrarToast],
  );

  useEffect(() => {
    cargar();
  }, [cargar]);

  const cambiarEstado = async (id: number) => {
    try {
      const { text } = await alternar(id);
      mostrarToast(text);
      cargar();
    } catch (err) {
      mostrarToast(err instanceof Error ? err.message : 'No se pudo cambiar el estado', 'error');
    }
  };

  return { items, cargar, cambiarEstado };
}

// Conteo de productos por marca o categoria (informativo)
function useConteoProductos(clave: 'marca' | 'categoria') {
  const [productos, setProductos] = useState<Producto[]>([]);
  useEffect(() => {
    catalogoProductosApi.todos().then(({ result }) => setProductos(result)).catch(() => setProductos([]));
  }, []);
  return useMemo(() => {
    const conteo = new Map<number, number>();
    productos.forEach((p) => conteo.set(p[clave].id, (conteo.get(p[clave].id) ?? 0) + 1));
    return conteo;
  }, [productos, clave]);
}

function Encabezado({ titulo, descripcion, boton, onNuevo }: {
  titulo: string; descripcion: string; boton: string; onNuevo: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-gutter-md">
      <div>
        <h1 className="font-headline text-headline-lg text-on-surface">{titulo}</h1>
        <p className="font-body text-body-md text-on-surface-variant">{descripcion}</p>
      </div>
      <button type="button" onClick={onNuevo} className={botonPrimario}>
        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">add</span>
        <span>{boton}</span>
      </button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Marcas
// ---------------------------------------------------------------------------

export function BrandsView() {
  const { items: marcas, cargar, cambiarEstado } = useCatalogo(marcasApi.todas, marcasApi.cambiarEstado);
  const conteo = useConteoProductos('marca');
  const [busqueda, setBusqueda] = useState('');
  const [editando, setEditando] = useState<Marca | 'nueva' | null>(null);

  const filtradas = (marcas ?? []).filter((m) => m.nombre.toLowerCase().includes(busqueda.trim().toLowerCase()));

  return (
    <div className="flex flex-col gap-gutter-lg">
      <Encabezado titulo="Marcas" boton="Nueva marca" onNuevo={() => setEditando('nueva')}
        descripcion="Marcas participantes en consignación y la comisión que retiene la tienda por cada venta." />

      <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-md">
        <div className="relative">
          <span className="material-symbols-outlined text-[18px] text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true">search</span>
          <input type="search" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} aria-label="Buscar marca"
            placeholder="Buscar marca..." className={`${inputClass} w-full pl-9`} />
        </div>
      </div>

      <div className="bg-surface-container-lowest border border-outline-variant rounded-md overflow-x-auto">
        {marcas === null ? (
          <p className="px-gutter-lg py-gutter-md font-body text-body-md text-on-surface-variant">Cargando marcas…</p>
        ) : filtradas.length === 0 ? (
          <p className="px-gutter-lg py-gutter-md font-body text-body-md text-on-surface-variant">
            {marcas.length === 0 ? 'Aún no hay marcas. Registra la primera para poder dar de alta productos.' : 'No hay marcas que coincidan.'}
          </p>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-outline-variant bg-surface-container-low">
                <th className="px-gutter-lg py-3 font-label text-label-md text-on-surface-variant">Marca</th>
                <th className="px-gutter-md py-3 font-label text-label-md text-on-surface-variant">Contacto</th>
                <th className="px-gutter-md py-3 font-label text-label-md text-on-surface-variant text-right">Comisión tienda</th>
                <th className="px-gutter-md py-3 font-label text-label-md text-on-surface-variant text-right">SKUs</th>
                <th className="px-gutter-md py-3 font-label text-label-md text-on-surface-variant">Estado</th>
                <th className="px-gutter-lg py-3 font-label text-label-md text-on-surface-variant text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {filtradas.map((m) => (
                <tr key={m.id} className="hover:bg-surface-container-low/50">
                  <td className="px-gutter-lg py-3">
                    <p className="font-body text-body-md text-on-surface font-medium">{m.nombre}</p>
                    {m.descripcion && <p className="font-body text-body-sm text-on-surface-variant line-clamp-1">{m.descripcion}</p>}
                  </td>
                  <td className="px-gutter-md py-3 font-body text-body-sm text-on-surface-variant">
                    {m.contacto || '—'}
                    {(m.correo || m.telefono) && <span className="block">{[m.correo, m.telefono].filter(Boolean).join(' · ')}</span>}
                  </td>
                  <td className="px-gutter-md py-3 text-right font-mono text-mono-md font-semibold tabular-nums">{m.porcentajeComision}%</td>
                  <td className="px-gutter-md py-3 text-right font-mono text-mono-md tabular-nums">{conteo.get(m.id) ?? 0}</td>
                  <td className="px-gutter-md py-3"><EstadoBadge activo={m.estado} femenino /></td>
                  <td className="px-gutter-lg py-3 text-right whitespace-nowrap">
                    <button type="button" onClick={() => setEditando(m)} className={`${botonFila} mr-2`}>Editar</button>
                    <button type="button" onClick={() => cambiarEstado(m.id)} className={botonFila}>
                      {m.estado ? 'Desactivar' : 'Activar'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {editando && (
        <ModalMarca marca={editando === 'nueva' ? null : editando} onCerrar={() => setEditando(null)}
          onGuardado={() => { setEditando(null); cargar(); }} />
      )}
    </div>
  );
}

function ModalMarca({ marca, onCerrar, onGuardado }: { marca: Marca | null; onCerrar: () => void; onGuardado: () => void }) {
  const [nombre, setNombre] = useState(marca?.nombre ?? '');
  const [descripcion, setDescripcion] = useState(marca?.descripcion ?? '');
  const [contacto, setContacto] = useState(marca?.contacto ?? '');
  const [correo, setCorreo] = useState(marca?.correo ?? '');
  const [telefono, setTelefono] = useState(marca?.telefono ?? '');
  const [comision, setComision] = useState(marca ? String(marca.porcentajeComision) : '');
  const { errores, error, enviando, enviar } = useEnvio(onGuardado);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const datos = {
      nombre: nombre.trim(), descripcion: descripcion.trim(), contacto: contacto.trim(),
      correo: correo.trim(), telefono: telefono.trim(), porcentajeComision: Number(comision),
    };
    enviar(() => (marca ? marcasApi.actualizar({ ...datos, id: marca.id }) : marcasApi.registrar(datos)));
  };

  return (
    <Modal titulo={marca ? 'Editar marca' : 'Registrar marca participante'} onCerrar={onCerrar}>
      <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-4">
        <Campo id="marca-nombre" etiqueta="Nombre comercial" error={errores.nombre}>
          <input id="marca-nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} className={inputClass} />
        </Campo>
        <Campo id="marca-desc" etiqueta="Descripción (opcional)" error={errores.descripcion}>
          <input id="marca-desc" value={descripcion} onChange={(e) => setDescripcion(e.target.value)} className={inputClass} />
        </Campo>
        <div className="grid grid-cols-2 gap-3">
          <Campo id="marca-contacto" etiqueta="Contacto" error={errores.contacto}>
            <input id="marca-contacto" value={contacto} onChange={(e) => setContacto(e.target.value)} className={inputClass} />
          </Campo>
          <Campo id="marca-tel" etiqueta="Teléfono" error={errores.telefono}>
            <input id="marca-tel" value={telefono} onChange={(e) => setTelefono(e.target.value)} className={inputClass} />
          </Campo>
        </div>
        <Campo id="marca-correo" etiqueta="Correo" error={errores.correo}>
          <input id="marca-correo" type="email" value={correo} onChange={(e) => setCorreo(e.target.value)} className={inputClass} />
        </Campo>
        <Campo id="marca-comision" etiqueta="Comisión de la tienda (%)" error={errores.porcentajeComision}
          ayuda={marca ? 'El cambio solo aplica a ventas nuevas; las anteriores conservan su comisión.' : 'Porcentaje de cada venta que se queda la tienda.'}>
          <input id="marca-comision" type="number" min={0} max={100} step="0.01" value={comision}
            onChange={(e) => setComision(e.target.value)} className={`${inputClass} font-mono`} />
        </Campo>
        <PieFormulario onCerrar={onCerrar} enviando={enviando} error={error} texto={marca ? 'Guardar cambios' : 'Registrar marca'} />
      </form>
    </Modal>
  );
}

// ---------------------------------------------------------------------------
// Categorias
// ---------------------------------------------------------------------------

export function CategoriesView() {
  const { items: categorias, cargar, cambiarEstado } = useCatalogo(categoriasApi.todas, categoriasApi.cambiarEstado);
  const conteo = useConteoProductos('categoria');
  const [editando, setEditando] = useState<Categoria | 'nueva' | null>(null);

  return (
    <div className="flex flex-col gap-gutter-lg">
      <Encabezado titulo="Categorías" boton="Nueva categoría" onNuevo={() => setEditando('nueva')}
        descripcion="Agrupación de productos para el catálogo y los reportes." />

      {categorias === null ? (
        <p className="font-body text-body-md text-on-surface-variant">Cargando categorías…</p>
      ) : categorias.length === 0 ? (
        <p className="font-body text-body-md text-on-surface-variant">Aún no hay categorías.</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-gutter-md">
          {categorias.map((c) => (
            <article key={c.id}
              className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-md">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h2 className="font-headline text-headline-sm text-on-surface">{c.nombre}</h2>
                  <EstadoBadge activo={c.estado} femenino />
                </div>
                <p className="font-body text-body-sm text-on-surface-variant mt-2">{c.descripcion || 'Sin descripción'}</p>
              </div>
              <div className="pt-3 border-t border-outline-variant flex items-center justify-between gap-2">
                <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
                  <span className="font-semibold text-on-surface">{conteo.get(c.id) ?? 0}</span> SKUs
                </span>
                <div className="flex gap-2">
                  <button type="button" onClick={() => setEditando(c)} className={botonFila}>Editar</button>
                  <button type="button" onClick={() => cambiarEstado(c.id)} className={botonFila}>
                    {c.estado ? 'Desactivar' : 'Activar'}
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {editando && (
        <ModalCategoria categoria={editando === 'nueva' ? null : editando} onCerrar={() => setEditando(null)}
          onGuardado={() => { setEditando(null); cargar(); }} />
      )}
    </div>
  );
}

function ModalCategoria({ categoria, onCerrar, onGuardado }: {
  categoria: Categoria | null; onCerrar: () => void; onGuardado: () => void;
}) {
  const [nombre, setNombre] = useState(categoria?.nombre ?? '');
  const [descripcion, setDescripcion] = useState(categoria?.descripcion ?? '');
  const { errores, error, enviando, enviar } = useEnvio(onGuardado);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const datos = { nombre: nombre.trim(), descripcion: descripcion.trim() };
    enviar(() => (categoria ? categoriasApi.actualizar({ ...datos, id: categoria.id }) : categoriasApi.registrar(datos)));
  };

  return (
    <Modal titulo={categoria ? 'Editar categoría' : 'Crear categoría'} onCerrar={onCerrar}>
      <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-4">
        <Campo id="cat-nombre" etiqueta="Nombre" error={errores.nombre}>
          <input id="cat-nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} className={inputClass} />
        </Campo>
        <Campo id="cat-desc" etiqueta="Descripción (opcional)" error={errores.descripcion}>
          <textarea id="cat-desc" rows={3} value={descripcion} onChange={(e) => setDescripcion(e.target.value)} className={`${inputClass} py-2`} />
        </Campo>
        <PieFormulario onCerrar={onCerrar} enviando={enviando} error={error} texto={categoria ? 'Guardar cambios' : 'Crear categoría'} />
      </form>
    </Modal>
  );
}
