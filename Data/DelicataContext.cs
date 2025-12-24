using Microsoft.EntityFrameworkCore;
using DELICATA_ELEGANZA.Models;

namespace DELICATA_ELEGANZA.Data
{
    public class DelicataContext : DbContext
    {
        public DelicataContext(DbContextOptions<DelicataContext> options) : base(options) { }

        public DbSet<Productos> Productos { get; set; }
        public DbSet<Categorias> Categorias { get; set; }
        public DbSet<Marcas> Marcas { get; set; }
        public DbSet<Materiales> Materiales { get; set; }
        public DbSet<Tipos> Tipos { get; set; }
        public DbSet<Usuario> Usuarios { get; set; }
        



        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            modelBuilder.Entity<Categorias>().HasKey(c => c.id_categoria);
            modelBuilder.Entity<Marcas>().HasKey(m => m.id_marca);
            modelBuilder.Entity<Materiales>().HasKey(m => m.id_material);
            modelBuilder.Entity<Tipos>().HasKey(t => t.id_tipo);
            modelBuilder.Entity<Productos>().HasKey(p => p.id_producto);
            modelBuilder.Entity<Usuario>().HasKey(u => u.IdUsuario);
            modelBuilder.Entity<Usuario>().HasIndex(u => u.Correo).IsUnique();


        }
    }
}

