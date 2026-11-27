# Mesa Caribe

Aplicación gastronómica del Atlántico basada en la exportación de Figma Make de Mesa Caribe. Incluye búsqueda por plato, comparación, fichas, Vitrina, Rutas del Sabor, Brújula y ajustes. El panel del vendedor permite actualizar el menú y programar la oferta del fin de semana.

## Ejecutar el MVP

Requiere Node.js 22.12 o superior.

```bash
npm ci
npm run dev
```

Vite muestra la URL local. Con Supabase configurado, `npm run dev` consulta la base del proyecto. Ejecuta `npm run demo` para probar el catálogo de Figma y editarlo en el navegador. En el inicio está el acceso al **Panel del vendedor**.

1. En **Panel del vendedor**, elige un negocio y cambia el precio o la disponibilidad de un plato. Puedes asignarle un fin de semana.
2. Regresa al catálogo y comprueba el cambio. Busca «chicharrón con yuca» para comparar las dos fichas.
3. En **Rutas del Sabor**, abre «El corredor del chuzo», envía un reporte de residuos y guarda el código.
4. En **Vista de operación**, pasa el reporte a revisión y registra cómo se atendió. En **Brújula** puedes consultar su estado con el código.

`npm run build` comprueba los tipos y genera la versión de producción en `dist/`.

## Conectar Supabase

Proyecto piloto **Mesa_Caribe**. Referencia `tsfvviibzpjlxywrjcnp`.

1. El proyecto piloto ya tiene aplicadas las migraciones de `supabase/migrations/`. Para aplicar el mismo esquema a otro entorno autorizado, vincúlalo con el CLI y verifica el destino con `--dry-run`. Ejemplo con el CLI v3:

   ```bash
   supabase login
   supabase link --project-ref ID_DEL_PROYECTO
   supabase db push --remote --dry-run
   supabase db push --remote
   ```

2. Copia `.env.example` a `.env.local`. Usa la URL `https://tsfvviibzpjlxywrjcnp.supabase.co` y la clave pública **publishable** de la sección Connect o API Keys. Si tu proyecto usa claves heredadas, también se admite la clave pública **anon**. Reinicia Vite al cambiar el archivo. Este archivo queda fuera del repositorio.
3. Desde Supabase Auth, crea las cuentas de los vendedores. Registra cada negocio en `mc_merchants` y vincula la cuenta con `mc_merchant_members`. Cada vendedor edita solo los productos de sus negocios. Un negocio se hace visible al marcar `is_published` después de revisar sus datos.
4. Vincula las cuentas de operación con `mc_operators`. Registra los recorridos y sus paradas en `mc_routes` y `mc_route_stops` y las ferias en `mc_events`. Configura en cada ruta el responsable y el enlace a avisos oficiales antes de publicarla.

El catálogo de Supabase incluye las 38 fichas y 10 rutas de ejemplo del diseño. La fecha, los trayectos y las distancias de estas referencias son ilustrativos. Para incorporar un negocio real, vincula su cuenta y verifica la ficha antes de publicarla. Puedes registrar sus coordenadas en `mc_merchants.latitude` y `mc_merchants.longitude` para que su distancia se calcule cuando el visitante use el GPS.

### Vincular el primer negocio

Ejecuta estas operaciones como administrador del proyecto. Usa los datos revisados del negocio y los UUID de Supabase Auth.

```sql
insert into public.mc_merchants (name, municipality, neighborhood, address, kind)
values ('Nombre del negocio', 'Barranquilla', 'Barrio', 'Dirección confirmada', 'Puesto de plaza')
returning id;

insert into public.mc_merchant_members (merchant_id, user_id)
values ('UUID_DEL_NEGOCIO', 'UUID_DEL_VENDEDOR');

-- Después de revisar la ficha del negocio:
update public.mc_merchants set is_published = true where id = 'UUID_DEL_NEGOCIO';

insert into public.mc_operators (user_id) values ('UUID_DEL_OPERADOR');
```

Los productos de la agenda tienen un sábado específico y uno o dos días de venta. Las fichas agotadas salen de esa agenda y las pausadas salen del catálogo público. La hora de actualización viene de PostgreSQL, y la fecha de la agenda se calcula en la zona horaria de Colombia.

Los reportes devuelven un código de seguimiento. El formulario almacena el detalle para el equipo autorizado. El seguimiento público muestra estado, responsable y fechas de atención. La meta de primera atención es de 72 horas.

## Recursos de Figma

El logo, el favicon, las fotografías y sus atribuciones se sirven desde `public/` con los archivos originales de la exportación. Los recursos de cada ficha se vinculan con la columna `mc_products.photo_path`.
