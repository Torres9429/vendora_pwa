package mx.edu.utez.servicio.categoria.control;

import java.util.Optional;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import mx.edu.utez.servicio.categoria.model.Categoria;
import mx.edu.utez.servicio.categoria.model.CategoriaDto;
import mx.edu.utez.servicio.categoria.model.CategoriaRepository;
import mx.edu.utez.servicio.utils.Message;
import mx.edu.utez.servicio.utils.TypesResponse;

@Service
public class CategoriaService {

    private final CategoriaRepository categoriaRepository;

    public CategoriaService(CategoriaRepository categoriaRepository) {
        this.categoriaRepository = categoriaRepository;
    }

    @Transactional(readOnly = true)
    public ResponseEntity<Object> findAll() {
        return new ResponseEntity<>(new Message(categoriaRepository.findAllByOrderByNombre(), "Listado de categorias", TypesResponse.SUCCESS), HttpStatus.OK);
    }

    @Transactional(readOnly = true)
    public ResponseEntity<Object> findAllByEstado(boolean estado) {
        return new ResponseEntity<>(new Message(categoriaRepository.findByEstadoOrderByNombre(estado), "Listado de categorias", TypesResponse.SUCCESS), HttpStatus.OK);
    }

    @Transactional(readOnly = true)
    public ResponseEntity<Object> findById(Long id) {
        Optional<Categoria> optional = categoriaRepository.findById(id);
        if (optional.isEmpty()) {
            return new ResponseEntity<>(new Message("La categoria no existe", TypesResponse.ERROR), HttpStatus.NOT_FOUND);
        }
        return new ResponseEntity<>(new Message(optional.get(), "Categoria encontrada", TypesResponse.SUCCESS), HttpStatus.OK);
    }

    @Transactional(rollbackFor = {Exception.class})
    public ResponseEntity<Object> save(CategoriaDto dto) {
        if (categoriaRepository.existsByNombreIgnoreCase(dto.getNombre().trim())) {
            return new ResponseEntity<>(new Message("Ya existe una categoria con ese nombre", TypesResponse.WARNING), HttpStatus.CONFLICT);
        }
        Categoria categoria = new Categoria();
        aplicarDatos(categoria, dto);
        categoria = categoriaRepository.saveAndFlush(categoria);
        return new ResponseEntity<>(new Message(categoria, "Categoria registrada", TypesResponse.SUCCESS), HttpStatus.CREATED);
    }

    @Transactional(rollbackFor = {Exception.class})
    public ResponseEntity<Object> update(CategoriaDto dto) {
        Optional<Categoria> optional = categoriaRepository.findById(dto.getId());
        if (optional.isEmpty()) {
            return new ResponseEntity<>(new Message("La categoria no existe", TypesResponse.ERROR), HttpStatus.NOT_FOUND);
        }
        if (categoriaRepository.existsByNombreIgnoreCaseAndIdNot(dto.getNombre().trim(), dto.getId())) {
            return new ResponseEntity<>(new Message("Ya existe una categoria con ese nombre", TypesResponse.WARNING), HttpStatus.CONFLICT);
        }
        Categoria categoria = optional.get();
        aplicarDatos(categoria, dto);
        categoria = categoriaRepository.saveAndFlush(categoria);
        return new ResponseEntity<>(new Message(categoria, "Categoria actualizada", TypesResponse.SUCCESS), HttpStatus.OK);
    }

    // Borrado logico: activa / desactiva la categoria
    @Transactional(rollbackFor = {Exception.class})
    public ResponseEntity<Object> changeStatus(CategoriaDto dto) {
        Optional<Categoria> optional = categoriaRepository.findById(dto.getId());
        if (optional.isEmpty()) {
            return new ResponseEntity<>(new Message("La categoria no existe", TypesResponse.ERROR), HttpStatus.NOT_FOUND);
        }
        Categoria categoria = optional.get();
        categoria.setEstado(!categoria.isEstado());
        categoria = categoriaRepository.saveAndFlush(categoria);
        String texto = categoria.isEstado() ? "Categoria activada" : "Categoria desactivada";
        return new ResponseEntity<>(new Message(categoria, texto, TypesResponse.SUCCESS), HttpStatus.OK);
    }

    private void aplicarDatos(Categoria categoria, CategoriaDto dto) {
        categoria.setNombre(dto.getNombre().trim());
        String descripcion = dto.getDescripcion();
        categoria.setDescripcion((descripcion == null || descripcion.isBlank()) ? null : descripcion.trim());
    }
}
