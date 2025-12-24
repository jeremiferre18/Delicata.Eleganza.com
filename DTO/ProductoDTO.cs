using System.Text.Json.Serialization;

public class ProductoDTO
{
    [JsonPropertyName("idProducto")]
    public int IdProducto { get; set; }

    [JsonPropertyName("nombre")]
    public string Nombre { get; set; }

    [JsonPropertyName("modelo")]
    public string Modelo { get; set; }

    [JsonPropertyName("color")]
    public string Color { get; set; }

    // Claves foráneas (pueden ser null)
    [JsonPropertyName("idCategoria")]
    public int? IdCategoria { get; set; }  // Cambié a int? para permitir null

    [JsonPropertyName("categoria")]
    public string Categoria { get; set; }

    [JsonPropertyName("idMarca")]
    public int? IdMarca { get; set; }  // Cambié a int? para permitir null

    [JsonPropertyName("marca")]
    public string Marca { get; set; }

    [JsonPropertyName("idMaterial")]
    public int? IdMaterial { get; set; }  // Cambié a int? para permitir null

    [JsonPropertyName("material")]
    public string Material { get; set; }

    [JsonPropertyName("idTipo")]
    public int? IdTipo { get; set; }  // Cambié a int? para permitir null

    [JsonPropertyName("tipo")]
    public string Tipo { get; set; }

    [JsonPropertyName("capacidad")]
    public string? Capacidad { get; set; }

    [JsonPropertyName("compartimentos")]
    public int? Compartimentos { get; set; }

    [JsonPropertyName("alto")]
    public string? Alto { get; set; }

    [JsonPropertyName("largo")]
    public string? Largo { get; set; }

    [JsonPropertyName("stock")]
    public int? Stock { get; set; }

    [JsonPropertyName("imagenUrl")]
    public string? ImagenUrl { get; set; }

    [JsonPropertyName("disponible")]
    public bool Disponible { get; set; }
}
