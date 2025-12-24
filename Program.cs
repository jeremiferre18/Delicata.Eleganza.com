using BCrypt.Net;
using DELICATA_ELEGANZA.Data;
using DELICATA_ELEGANZA.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using System.Text;
using Microsoft.AspNetCore.ResponseCompression; // <--- NUEVO (Asegúrate de que esté)

var builder = WebApplication.CreateBuilder(args);

// 1. COMPRESIÓN DE RESPUESTA (Configuración del servicio)
builder.Services.AddResponseCompression(options =>
{
    options.EnableForHttps = true;
    options.Providers.Add<GzipCompressionProvider>();
}); // <--- NUEVO

builder.Services
    .AddControllers()
    .AddJsonOptions(opts =>
    {
        opts.JsonSerializerOptions.PropertyNamingPolicy = null;
    });

builder.Services.AddScoped<EmailService>();

builder.Services.AddDbContext<DelicataContext>(opt =>
    opt.UseSqlServer(builder.Configuration.GetConnectionString("DefaultConnection")));

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    c.OperationFilter<DELICATA_ELEGANZA.Swagger.FileUploadOperationFilter>();
});

builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowAll", policy =>
        policy.AllowAnyHeader()
              .AllowAnyMethod()
              .AllowAnyOrigin());
});

var app = builder.Build();

// ==========================================
// CONFIGURACIÓN DEL PIPELINE (ORDEN CRÍTICO)
// ==========================================

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseHttpsRedirection();

// 2. ACTIVAR COMPRESIÓN (Debe ir antes de StaticFiles)
app.UseResponseCompression(); // <--- NUEVO

// 3. ARCHIVOS ESTÁTICOS CON CACHÉ
app.UseDefaultFiles();
app.UseStaticFiles(new StaticFileOptions
{
    OnPrepareResponse = ctx =>
    {
        // Cache por 1 año (31536000 seg) para optimizar el rendimiento de Lighthouse
        ctx.Context.Response.Headers.Append("Cache-Control", "public,max-age=31536000");
    }
}); // <--- REEMPLAZA TU UseStaticFiles ANTERIOR POR ESTE

app.UseCors("AllowAll");

app.UseAuthorization();

app.MapControllers();

app.Run();