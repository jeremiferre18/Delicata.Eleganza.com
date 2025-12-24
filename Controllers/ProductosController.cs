using DELICATA_ELEGANZA.Data;
using DELICATA_ELEGANZA.DTO;
using DELICATA_ELEGANZA.Models;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System;
using System.IO;
using System.Linq;
using System.Text.Json.Serialization;
using System.Text.RegularExpressions;
using System.Threading.Tasks;
using SixLabors.ImageSharp;
using SixLabors.ImageSharp.Processing;
using SixLabors.ImageSharp.Formats.Jpeg;
using SixLabors.ImageSharp.Formats.Png;



namespace DELICATA_ELEGANZA.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class ProductosController : ControllerBase
    {
        private readonly DelicataContext _context;

        public ProductosController(DelicataContext context)
        {
            _context = context;
        }

        // ============================================================
        // GET: api/Productos
        // ============================================================
        [HttpGet]
        public async Task<IActionResult> GetProductos()
        {
            try
            {
                var productos = await _context.Productos
                    .AsNoTracking() // 🚀 mejora enorme de performance
                    .Select(p => new ProductoDTO
                    {
                        IdProducto = p.id_producto,
                        Nombre = p.Nombre,
                        Modelo = p.Modelo,
                        Color = p.Color,

                        IdCategoria = p.id_categoria,
                        Categoria = p.Categoria != null
                            ? p.Categoria.Nombre
                            : "Sin categoría",

                        IdMarca = p.id_marca,
                        Marca = p.Marca != null
                            ? p.Marca.Nombre
                            : "Sin marca",

                        IdMaterial = p.id_material,
                        Material = p.Material != null
                            ? p.Material.Nombre
                            : "Sin material",

                        IdTipo = p.id_tipo,
                        Tipo = p.Tipo != null
                            ? p.Tipo.Nombre
                            : "Sin tipo",

                        Compartimentos = p.Compartimentos,
                        Capacidad = string.IsNullOrWhiteSpace(p.Capacidad)
                            ? "N/D"
                            : p.Capacidad,

                        Alto = p.Alto,
                        Largo = p.Largo,
                        Stock = p.Stock,

                        ImagenUrl = string.IsNullOrEmpty(p.ImagenUrl)
                            ? "/ImagenUrl/default.jpg"
                            : p.ImagenUrl,

                        Disponible = p.Disponible
                    })
                    .ToListAsync();

                return Ok(productos);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new
                {
                    mensaje = "Error al obtener productos",
                    detalle = ex.Message
                });
            }
        }
        // ============================================================
        // GET: api/Productos/paginado
        // ============================================================
        [HttpGet("paginado")]
        public async Task<IActionResult> GetProductosPaginado(
            int page = 1,
            int pageSize = 12)
        {
            var query = _context.Productos.AsNoTracking();

            var total = await query.CountAsync();

            var productos = await query
                .OrderBy(p => p.id_producto)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .Select(p => new ProductoDTO
                {
                    IdProducto = p.id_producto,
                    Nombre = p.Nombre,
                    Modelo = p.Modelo,
                    Color = p.Color,
                    Stock = p.Stock,
                    Disponible = p.Disponible,
                    ImagenUrl = string.IsNullOrEmpty(p.ImagenUrl)
                        ? "/ImagenUrl/default.jpg"
                        : p.ImagenUrl
                })
                .ToListAsync();

            return Ok(new
            {
                total,
                productos
            });
        }


        [HttpGet("{id}")]
        public async Task<ActionResult<ProductoDTO>> GetProducto(int id)
        {
            var producto = await _context.Productos
    .AsNoTracking()
    .Include(p => p.Categoria)
    .Include(p => p.Marca)
    .Include(p => p.Material)
    .Include(p => p.Tipo)
    .FirstOrDefaultAsync(p => p.id_producto == id);


            if (producto == null)
                return NotFound();

            var productoDTO = new ProductoDTO
            {
                IdProducto = producto.id_producto,
                Nombre = producto.Nombre,
                Modelo = producto.Modelo,
                Color = producto.Color,

                // Usamos las relaciones con los Nombres
                IdCategoria = producto.id_categoria,
                IdMarca = producto.id_marca,
                IdMaterial = producto.id_material,
                IdTipo = producto.id_tipo,

                Categoria = producto.Categoria?.Nombre ?? "—",   // Aquí se asigna el nombre de la categoría
                Marca = producto.Marca?.Nombre ?? "—",           // Aquí se asigna el nombre de la marca
                Material = producto.Material?.Nombre ?? "—",     // Aquí se asigna el nombre del material
                Tipo = producto.Tipo?.Nombre ?? "—",             // Aquí se asigna el nombre del tipo

                Compartimentos = producto.Compartimentos,
                Capacidad = producto.Capacidad,
                Alto = producto.Alto,
                Largo = producto.Largo,
                Stock = producto.Stock,

                ImagenUrl = producto.ImagenUrl ?? "/ImagenUrl/default.jpg", // Cambié esto por seguridad
                Disponible = producto.Disponible
            };

            return Ok(productoDTO);
        }

        // ============================================================
        // PUT: api/Productos/5
        // ============================================================
        [HttpPut("{id}")]
        [ApiExplorerSettings(IgnoreApi = true)]
        public async Task<IActionResult> UpdateProducto(
       int id,
       [FromForm] ProductoUpdateDTO productoDto,
       [FromForm] IFormFile? imagen)


        {
            var producto = await _context.Productos
                .FirstOrDefaultAsync(p => p.id_producto == id);

            if (producto == null)
                return NotFound();

            // 🔹 Actualizar datos básicos
            producto.Nombre = productoDto.Nombre;
            producto.Modelo = productoDto.Modelo;
            producto.Color = productoDto.Color;
            producto.Capacidad = productoDto.Capacidad;
            producto.Alto = productoDto.Alto;
            producto.Largo = productoDto.Largo;
            producto.Compartimentos = productoDto.Compartimentos;
            producto.Stock = productoDto.Stock ?? producto.Stock;
            producto.Disponible = producto.Stock > 0;



            // 🔹 FKs
            producto.id_categoria = await GetOrCreateCategoria(productoDto.Categoria);
            producto.id_marca = await GetOrCreateMarca(productoDto.Marca);
            producto.id_tipo = await GetOrCreateTipo(productoDto.Tipo);
            producto.id_material = await GetOrCreateMaterial(productoDto.Material);

            // 🔹 Imagen (opcional)
            if (imagen != null && imagen.Length > 0)
            {
                // borrar imagen anterior
                if (!string.IsNullOrEmpty(producto.ImagenUrl))
                {
                    var rutaVieja = Path.Combine(
                        Directory.GetCurrentDirectory(),
                        "wwwroot",
                        producto.ImagenUrl.TrimStart('/')
                    );

                    if (System.IO.File.Exists(rutaVieja))
                        System.IO.File.Delete(rutaVieja);
                }

                producto.ImagenUrl = await ProcesarImagenAsync(imagen);
            }

            // 🔥 GUARDAR CAMBIOS (CRÍTICO)
            await _context.SaveChangesAsync();

            return NoContent();
        }





        private bool ProductoExists(int id)
        {
            // Verificar si el producto existe en la base de datos
            return _context.Productos.Any(p => p.id_producto == id);
        }




        // ============================================================
        // POST: api/Productos
        // ============================================================
        [HttpPost]
        [ApiExplorerSettings(IgnoreApi = true)]
        public async Task<ActionResult<Productos>> PostProducto(
      [FromForm] ProductoCreateDTO productoDto,
      [FromForm] IFormFile? imagen)


        {
            if (productoDto == null)
                return BadRequest("Datos incompletos.");

            var nuevoProducto = new Productos
            {
                Nombre = productoDto.Nombre,
                Modelo = productoDto.Modelo,
                Color = productoDto.Color,
                Capacidad = productoDto.Capacidad,
                Alto = productoDto.Alto,
                Largo = productoDto.Largo,
                Compartimentos = productoDto.Compartimentos,
                Stock = productoDto.Stock,
             
            };
            nuevoProducto.Disponible = nuevoProducto.Stock > 0;


            // Claves foráneas
            nuevoProducto.id_categoria = await GetOrCreateCategoria(productoDto.Categoria);
            nuevoProducto.id_marca = await GetOrCreateMarca(productoDto.Marca);
            nuevoProducto.id_tipo = await GetOrCreateTipo(productoDto.Tipo);
            nuevoProducto.id_material = await GetOrCreateMaterial(productoDto.Material);

            // Imagen
            if (imagen != null && imagen.Length > 0)
            {
                var uploadsFolder = Path.Combine(
                    Directory.GetCurrentDirectory(),
                    "wwwroot",
                    "ImagenUrl"
                );

                if (!Directory.Exists(uploadsFolder))
                    Directory.CreateDirectory(uploadsFolder);

                // ✅ DECLARAR EXT ANTES DE USARLA
                if (imagen != null && imagen.Length > 0)
                {
                    nuevoProducto.ImagenUrl = await ProcesarImagenAsync(imagen);
                }

            }

            _context.Productos.Add(nuevoProducto);
            await _context.SaveChangesAsync();

            return CreatedAtAction(
                "GetProducto",
                new { id = nuevoProducto.id_producto },
                nuevoProducto
            );
        }


        // ============================================================
        // DELETE: api/Productos/5
        // ============================================================
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteProducto(int id)
        {
            var producto = await _context.Productos.FindAsync(id);
            if (producto == null)
                return NotFound();

            // 🔥 borrar imagen física
            if (!string.IsNullOrEmpty(producto.ImagenUrl))
            {
                var ruta = Path.Combine(
                    Directory.GetCurrentDirectory(),
                    "wwwroot",
                    producto.ImagenUrl.TrimStart('/')
                );

                if (System.IO.File.Exists(ruta))
                    System.IO.File.Delete(ruta);
            }

            _context.Productos.Remove(producto);
            await _context.SaveChangesAsync();

            return NoContent();
        }


        // ============================================================
        // Métodos auxiliares para resolver/crear FK
        // ============================================================
        private async Task<int?> GetOrCreateCategoria(string nombre)
        {
            if (string.IsNullOrWhiteSpace(nombre)) return null;
            nombre = nombre.Trim();

            var existente = await _context.Categorias
                .FirstOrDefaultAsync(c => c.Nombre.ToLower() == nombre.ToLower());

            if (existente != null) return existente.id_categoria;

            var nueva = new Categorias { Nombre = nombre };
            _context.Categorias.Add(nueva);
            await _context.SaveChangesAsync();
            return nueva.id_categoria;
        }

        private async Task<int?> GetOrCreateMarca(string nombre)
        {
            if (string.IsNullOrWhiteSpace(nombre)) return null;
            nombre = nombre.Trim();

            var existente = await _context.Marcas
                .FirstOrDefaultAsync(c => c.Nombre.ToLower() == nombre.ToLower());

            if (existente != null) return existente.id_marca;

            var nueva = new Marcas { Nombre = nombre };
            _context.Marcas.Add(nueva);
            await _context.SaveChangesAsync();
            return nueva.id_marca;
        }

        private async Task<int?> GetOrCreateTipo(string nombre)
        {
            if (string.IsNullOrWhiteSpace(nombre)) return null;
            nombre = nombre.Trim();

            var existente = await _context.Tipos
                .FirstOrDefaultAsync(c => c.Nombre.ToLower() == nombre.ToLower());

            if (existente != null) return existente.id_tipo;

            var nueva = new Tipos { Nombre = nombre };
            _context.Tipos.Add(nueva);
            await _context.SaveChangesAsync();
            return nueva.id_tipo;
        }

        private async Task<int?> GetOrCreateMaterial(string nombre)
        {
            if (string.IsNullOrWhiteSpace(nombre)) return null;
            nombre = nombre.Trim();

            var existente = await _context.Materiales
                .FirstOrDefaultAsync(c => c.Nombre.ToLower() == nombre.ToLower());

            if (existente != null) return existente.id_material;

            var nueva = new Materiales { Nombre = nombre };
            _context.Materiales.Add(nueva);
            await _context.SaveChangesAsync();
            return nueva.id_material;
        }

        private async Task<string> ProcesarImagenAsync(IFormFile imagen)
        {
            var uploadsFolder = Path.Combine(
                Directory.GetCurrentDirectory(),
                "wwwroot",
                "ImagenUrl"
            );

            if (!Directory.Exists(uploadsFolder))
                Directory.CreateDirectory(uploadsFolder);

            var fileName = $"{Guid.NewGuid()}.jpg";
            var filePath = Path.Combine(uploadsFolder, fileName);

            using var image = await Image.LoadAsync(imagen.OpenReadStream());

            // 🔥 NORMALIZAR RESOLUCIÓN
            image.Mutate(x => x.Resize(new ResizeOptions
            {
                Size = new Size(1000, 1000),
                Mode = ResizeMode.Max // mantiene proporción
            }));

            // 🔥 GUARDAR CON BUENA CALIDAD
            await image.SaveAsync(
                filePath,
                new JpegEncoder
                {
                    Quality = 85 // equilibrio perfecto calidad/peso
                }
            );

            return $"/ImagenUrl/{fileName}";
        }

    }
}

