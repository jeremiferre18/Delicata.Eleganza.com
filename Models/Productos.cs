using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using System.Text.Json.Serialization;

namespace DELICATA_ELEGANZA.Models
{
    public class Productos
    {
        [Key]
        public int id_producto { get; set; }

        [Required]
        [StringLength(200)]
        public string Nombre { get; set; }

        public string Modelo { get; set; }
        public string Color { get; set; }

        // Utilizar JsonPropertyName para mapear correctamente los nombres
        [JsonPropertyName("IdCategoria")]
        public int? id_categoria { get; set; }

        [JsonPropertyName("IdMarca")]
        public int? id_marca { get; set; }

        [JsonPropertyName("IdTipo")]
        public int? id_tipo { get; set; }

        [JsonPropertyName("IdMaterial")]
        public int? id_material { get; set; }

        public int? Compartimentos { get; set; }
        public string? Capacidad { get; set; }
        public string? Alto { get; set; }
        public string? Largo { get; set; }
        public int? Stock { get; set; }
        public string? ImagenUrl { get; set; }
        public bool Disponible { get; set; }



        // --- Propiedades de navegación (necesarios para Include)
        [ForeignKey("id_categoria")]
        public Categorias Categoria { get; set; }

        [ForeignKey("id_marca")]
        public Marcas Marca { get; set; }

        [ForeignKey("id_material")]
        public Materiales Material { get; set; }

        [ForeignKey("id_tipo")]
        public Tipos Tipo { get; set; }
    }
}
