package mx.edu.utez.servicio.producto.control;

import java.util.Optional;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import mx.edu.utez.servicio.categoria.model.Categoria;
import mx.edu.utez.servicio.categoria.model.CategoriaRepository;
import mx.edu.utez.servicio.marca.model.Marca;
import mx.edu.utez.servicio.marca.model.MarcaRepository;
import mx.edu.utez.servicio.producto.model.Producto;
import mx.edu.utez.servicio.producto.model.ProductoDto;
import mx.edu.utez.servicio.producto.model.ProductoRepository;
import mx.edu.utez.servicio.utils.Message;
import mx.edu.utez.servicio.utils.TypesResponse;

@Service
public class ProductoService {

    private final ProductoRepository productoRepository;
    private final MarcaRepository marcaRepository;
    private final CategoriaRepository categoriaRepository;

    public ProductoService(ProductoRepository productoRepository, MarcaRepository marcaRepository,
                           CategoriaRepository categoriaRepository) {
        this.productoRepository = productoRepository;
        this.marcaRepository = marcaRepository;
        this.categoriaRepository = categoriaRepository;
    }

    @Transactional(readOnly = true)
    public ResponseEntity<Object> findAll() {
        return new ResponseEntity<>(new Message(productoRepository.findAllByOrderByNombre(), "Listado de productos", TypesResponse.SUCCESS), HttpStatus.OK);
    }

    @Transactional(readOnly = true)
    public ResponseEntity<Object> findAllByEstado(boolean estado) {
        return new ResponseEntity<>(new Message(productoRepository.findByEstadoOrderByNombre(estado), "Listado de productos", TypesResponse.SUCCESS), HttpStatus.OK);
    }

    @Transactional(readOnly = true)
    public ResponseEntity<Object> findByMarca(Long marcaId) {
        return new ResponseEntity<>(new Message(productoRepository.findByMarcaIdOrderByNombre(marcaId), "Productos de la marca", TypesResponse.SUCCESS), HttpStatus.OK);
    }

    @Transactional(readOnly = true)
    public ResponseEntity<Object> findById(Long id) {
        Optional<Producto> optional = productoRepository.findById(id);
        if (optional.isEmpty()) {
            return new ResponseEntity<>(new Message("El producto no existe", TypesResponse.ERROR), HttpStatus.NOT_FOUND);
        }
        return new ResponseEntity<>(new Message(optional.get(), "Producto encontrado", TypesResponse.SUCCESS), HttpStatus.OK);
    }

    @Transactional(rollbackFor = {Exception.class})
    public ResponseEntity<Object> save(ProductoDto dto) {
        String sku = dto.getSku().trim().toUpperCase();
        String codigoBarras = limpiar(dto.getCodigoBarras());
        if (productoRepository.existsBySkuIgnoreCase(sku)) {
            return new ResponseEntity<>(new Message("Ya existe un producto con ese SKU", TypesResponse.WARNING), HttpStatus.CONFLICT);
        }
        if (codigoBarras != null && productoRepository.existsByCodigoBarras(codigoBarras)) {
            return new ResponseEntity<>(new Message("Ya existe un producto con ese codigo de barras", TypesResponse.WARNING), HttpStatus.CONFLICT);
        }
        ResponseEntity<Object> error = validarRelaciones(dto);
        if (error != null) {
            return error;
        }
        Producto producto = new Producto();
        aplicarDatos(producto, dto, sku, codigoBarras);
        producto = productoRepository.saveAndFlush(producto);
        return new ResponseEntity<>(new Message(producto, "Producto registrado", TypesResponse.SUCCESS), HttpStatus.CREATED);
    }

    // El cambio de precio solo afecta ventas futuras: cada detalle de venta guarda su precio
    @Transactional(rollbackFor = {Exception.class})
    public ResponseEntity<Object> update(ProductoDto dto) {
        Optional<Producto> optional = productoRepository.findById(dto.getId());
        if (optional.isEmpty()) {
            return new ResponseEntity<>(new Message("El producto no existe", TypesResponse.ERROR), HttpStatus.NOT_FOUND);
        }
        String sku = dto.getSku().trim().toUpperCase();
        String codigoBarras = limpiar(dto.getCodigoBarras());
        if (productoRepository.existsBySkuIgnoreCaseAndIdNot(sku, dto.getId())) {
            return new ResponseEntity<>(new Message("Ya existe un producto con ese SKU", TypesResponse.WARNING), HttpStatus.CONFLICT);
        }
        if (codigoBarras != null && productoRepository.existsByCodigoBarrasAndIdNot(codigoBarras, dto.getId())) {
            return new ResponseEntity<>(new Message("Ya existe un producto con ese codigo de barras", TypesResponse.WARNING), HttpStatus.CONFLICT);
        }
        ResponseEntity<Object> error = validarRelaciones(dto);
        if (error != null) {
            return error;
        }
        Producto producto = optional.get();
        aplicarDatos(producto, dto, sku, codigoBarras);
        producto = productoRepository.saveAndFlush(producto);
        return new ResponseEntity<>(new Message(producto, "Producto actualizado", TypesResponse.SUCCESS), HttpStatus.OK);
    }

    // Borrado logico: activa / desactiva el producto
    @Transactional(rollbackFor = {Exception.class})
    public ResponseEntity<Object> changeStatus(ProductoDto dto) {
        Optional<Producto> optional = productoRepository.findById(dto.getId());
        if (optional.isEmpty()) {
            return new ResponseEntity<>(new Message("El producto no existe", TypesResponse.ERROR), HttpStatus.NOT_FOUND);
        }
        Producto producto = optional.get();
        producto.setEstado(!producto.isEstado());
        producto = productoRepository.saveAndFlush(producto);
        String texto = producto.isEstado() ? "Producto activado" : "Producto desactivado";
        return new ResponseEntity<>(new Message(producto, texto, TypesResponse.SUCCESS), HttpStatus.OK);
    }

    // La marca y la categoria deben existir y estar activas
    private ResponseEntity<Object> validarRelaciones(ProductoDto dto) {
        Optional<Marca> marca = marcaRepository.findById(dto.getMarcaId());
        if (marca.isEmpty() || !marca.get().isEstado()) {
            return new ResponseEntity<>(new Message("La marca no existe o esta inactiva", TypesResponse.WARNING), HttpStatus.BAD_REQUEST);
        }
        Optional<Categoria> categoria = categoriaRepository.findById(dto.getCategoriaId());
        if (categoria.isEmpty() || !categoria.get().isEstado()) {
            return new ResponseEntity<>(new Message("La categoria no existe o esta inactiva", TypesResponse.WARNING), HttpStatus.BAD_REQUEST);
        }
        return null;
    }

    private void aplicarDatos(Producto producto, ProductoDto dto, String sku, String codigoBarras) {
        producto.setSku(sku);
        producto.setCodigoBarras(codigoBarras);
        producto.setNombre(dto.getNombre().trim());
        producto.setDescripcion(limpiar(dto.getDescripcion()));
        producto.setPrecio(dto.getPrecio());
        producto.setStockMinimo(dto.getStockMinimo());
        producto.setImagenUrl(limpiar(dto.getImagenUrl()));
        producto.setMarca(marcaRepository.getReferenceById(dto.getMarcaId()));
        producto.setCategoria(categoriaRepository.getReferenceById(dto.getCategoriaId()));
    }

    private String limpiar(String valor) {
        return (valor == null || valor.isBlank()) ? null : valor.trim();
    }
}
