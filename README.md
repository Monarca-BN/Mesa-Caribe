# Mesa Caribe

MVP para consultar qué comer este fin de semana en Barranquilla y Soledad. Los vendedores mantienen la información del menú y el equipo de operación atiende reportes de fichas y de residuos en las rutas.

## Ejecutar el MVP

Requiere Node.js 22.12 o superior.

```bash
npm ci
npm run dev
```

Vite muestra la URL local. Con Supabase configurado, `npm run dev` consulta la base de datos del proyecto. Para abrir las fichas, rutas y negocios ficticios, ejecuta `npm run demo`. Los cambios de la demo se guardan en el navegador. Puede probarse la siguiente secuencia:

1. En **Panel vendedor**, elige un negocio y cambia el precio o la disponibilidad de un plato del fin de semana.
2. Regresa al inicio y comprueba el cambio. Usa **Ver todos los platos** para comparar las dos fichas de chicharrón con yuca.
3. En **Rutas y ferias**, abre «De la plaza a Soledad», envía un reporte de residuos y guarda el código.
4. En **Operación**, pasa ese reporte a revisión y registra cómo se atendió. Usa **Seguir un reporte** para consultar el resultado con el código.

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

El catálogo en vivo empieza vacío hasta que haya datos publicados. La migración crea solo el esquema del MVP. Los ejemplos del navegador nunca se envían a Supabase.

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

## Créditos de fotografías

Fotos ilustrativas generadas con ImageGen y optimizadas en `public/media/`. Los encargos fueron fotografías editoriales de comida caribeña colombiana sin personas, texto ni marcas: un plato de chicharrón y yuca en una mesa verde de mercado, arepas de huevo abiertas en un plato azul, butifarra soledeña con limón sobre loza blanca y chicharrón con yuca sobre un mantel rojo.
