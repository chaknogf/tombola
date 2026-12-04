# Tómbola

Aplicación Angular standalone con una tómbola animada en canvas para sortear
números al azar. Eliges el rango, giras el bombo y el número ganador sale con
confeti junto al historial de extracciones.

## Desarrollo

El proyecto usa **pnpm** (`pnpm@12.5.1`).

```bash
pnpm install
pnpm start
```

Abre `http://localhost:4200`.

## Build de producción

```bash
pnpm build
```

El resultado se genera en `dist/tombola/browser`.

## Tests

```bash
pnpm test
```

## Desplegar en Vercel

El proyecto ya incluye `vercel.json` con el comando de build, la carpeta de
salida (`dist/tombola/browser`) y la reescritura SPA.

### Opción A: desde la web de Vercel

1. Sube el proyecto a GitHub, GitLab o Bitbucket.
2. En Vercel, pulsa **Add New → Project** e importa el repositorio.
3. Vercel detecta Angular y `vercel.json`; no cambies nada.
4. Pulsa **Deploy**.

### Opción B: desde la terminal

```bash
pnpm dlx vercel
pnpm dlx vercel --prod
```

La primera vez responde a las preguntas con los valores por defecto (el
`vercel.json` ya trae la configuración correcta).

## Estructura

- `src/app/tombola.component.ts`: componente standalone con la animación,
  física de bolas, confeti y lógica del sorteo.
- `src/app/app.ts`: componente raíz que monta `<app-tombola />`.
- `src/index.html`: metadatos, fuente Bricolage Grotesque y favicon.
- `vercel.json`: configuración de despliegue.
# tombola
# tombola
