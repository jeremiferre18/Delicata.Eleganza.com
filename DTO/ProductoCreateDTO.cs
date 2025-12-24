using System.ComponentModel.DataAnnotations;

namespace DELICATA_ELEGANZA.DTO
{
    public class ProductoCreateDTO
    {
        [Required(ErrorMessage ="El producto debe tener un nombre obligatoriamente.")]
        public string Nombre { get; set; }

        [Required(ErrorMessage ="El modelo es obligatorio.")]
        public string Modelo { get; set; }

        [Required(ErrorMessage ="El color es obligatorio.")]
        public string Color { get; set; }

        // Datalist: se envían los nombres, no IDs
        public string Categoria { get; set; }
        public string Marca { get; set; }
        public string Tipo { get; set; }
        public string Material { get; set; }

        // Resto de propiedades
        public int? Compartimentos { get; set; }
        public string Capacidad { get; set; }
        public string Alto { get; set; }
        public string Largo { get; set; }
        public int Stock { get; set; }
      
    }
}

