#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const { MongoClient } = require('mongodb');
require('dotenv').config();

const config = {
  host: process.env.MONGO_HOST,
  port: process.env.MONGO_PORT ? parseInt(process.env.MONGO_PORT, 10) : 27017,
  db: process.env.MONGO_DB,
  user: process.env.MONGO_USER,
  pass: process.env.MONGO_PASS,
  authSource: process.env.MONGO_AUTH_SOURCE || process.env.MONGO_DB,
  collection: process.env.MONGO_COLLECTION || 'users',
  batchSize: process.env.MONGO_BATCH_SIZE ? parseInt(process.env.MONGO_BATCH_SIZE, 10) : 100,
};

const required = ['host', 'db', 'user', 'pass'];
const missing = required.filter((key) => !config[key]);

if (missing.length > 0) {
  console.error(`Faltan variables de entorno obligatorias: ${missing.join(', ')}`);
  console.error('Crea un archivo .env basado en .env.example y define las variables necesarias.');
  process.exit(1);
}

config.uri = `mongodb://${encodeURIComponent(config.user)}:${encodeURIComponent(config.pass)}@${config.host}:${config.port}/${config.db}?authSource=${config.authSource}`;

const inputPath = path.join(__dirname, 'asesores.json');

function chunkArray(items, size) {
  const chunks = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}

function buildOperations(records) {
  return records.map((record) => ({
    updateOne: {
      filter: { segCveAgenteId: String(record['CLAVE ASESOR']) },
      update: {
        $set: {
          lName: String(record.lName),
          advisorPhone: String(record.CELULAR),
          email: String(record.CORREO),
          activeAdvisor: Boolean(record['ESTATUS T1']),
          'lastedit.date': new Date(),
        },
      },
    },
  }));
}

async function main() {
  if (!fs.existsSync(inputPath)) {
    console.error(`No se encontró el archivo: ${inputPath}`);
    process.exit(1);
  }

  const raw = fs.readFileSync(inputPath, 'utf8');
  let records;

  try {
    records = JSON.parse(raw);
  } catch (error) {
    console.error('El archivo asesores.json no es un JSON válido:', error.message);
    process.exit(1);
  }

  if (!Array.isArray(records)) {
    console.error('El archivo asesores.json debe contener un arreglo de objetos.');
    process.exit(1);
  }

  const operations = buildOperations(records);
  const asesorIds = records.map((record) => String(record['CLAVE ASESOR']));
  const batches = chunkArray(operations, config.batchSize);
  const batchIds = chunkArray(asesorIds, config.batchSize);

  console.log(`Procesando ${records.length} registros en ${batches.length} lote(s).`);

  const client = new MongoClient(config.uri, {
    serverSelectionTimeoutMS: 10000,
  });

  try {
    await client.connect();
    const db = client.db(config.db);
    const collection = db.collection(config.collection);

    for (let i = 0; i < batches.length; i += 1) {
      const result = await collection.bulkWrite(batches[i], { ordered: false });
      console.log(`Lote ${i + 1}/${batches.length} - Asesores: ${batchIds[i].join(', ')}`);
      console.log({
        ok: result.ok,
        nMatched: result.nMatched,
        nModified: result.nModified,
        nUpserted: result.nUpserted,
      });
    }
  } finally {
    await client.close();
  }
}

main().catch((error) => {
  console.error('Error al actualizar la base de datos:', error);
  process.exit(1);
});
