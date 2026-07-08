# Actualizador de asesores

Este proyecto actualiza la colección `users` de MongoDB a partir del archivo `asesores.json`.

## Requisitos

- Node.js 12 o superior
- npm

## Instalación

```bash
npm install
```

## Configuración

Copia el archivo de ejemplo y define tus variables de conexión:

```bash
cp .env.example .env
```

Luego edita `.env` con los valores de tu base de datos.

## Ejecución

```bash
npm start
```

El script conecta a MongoDB usando la configuración definida en el archivo `.env` y aplica los cambios en lotes de hasta 100 registros.

## Archivos importantes

- `asesores.json`: fuente de datos con los registros a actualizar.
- `actualizar_asesores_db.js`: script principal que lee el JSON y actualiza la base de datos.
- `package.json`: configuración del proyecto y dependencias.
