using System.ComponentModel.DataAnnotations;

namespace DELICATA_ELEGANZA.DTO
{
    public class ProductoUpdateDTO
    {
        [Required(ErrorMessage ="El producto debe contener un nombre obligatoriamente.")]
        public string Nombre { get; set; }

        public string Modelo { get; set; }
        public string Color { get; set; }

        // Datalist: se envían los nombres
        public string Categoria { get; set; }
        public string Marca { get; set; }
        public string Tipo { get; set; }
        public string Material { get; set; }

        public int? Compartimentos { get; set; }
        public string Capacidad { get; set; }
        public string Alto { get; set; }
        public string Largo { get; set; }
        public int? Stock { get; set; }
        public string? ImagenUrl { get; set; }
       

    }
}
