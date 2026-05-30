import { composeServices } from '@apollo/composition';
import { parse } from 'graphql';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const identitySchemaPath = path.join(__dirname, '../identity/schema.graphql');
const catalogSchemaPath = path.join(__dirname, '../catalog/schema.graphql');
const biddingSchemaPath = path.join(__dirname, '../bidding/graph/schema.graphqls');

console.log('Loading schemas...');
let identitySchema = fs.readFileSync(identitySchemaPath, 'utf8');
let catalogSchema = fs.readFileSync(catalogSchemaPath, 'utf8');
const biddingSchema = fs.readFileSync(biddingSchemaPath, 'utf8');

console.log('Applying Federation directives for printed NestJS schemas...');

// 1. In Identity, add @key to User
identitySchema = identitySchema.replace('type User {', 'type User @key(fields: "id") {');

// 2. In Catalog, add @key to Auction
catalogSchema = catalogSchema.replace('type Auction {', 'type Auction @key(fields: "id") {');

// 3. In Catalog, add @key, @extends and @external to User
catalogSchema = catalogSchema.replace(
  /type User \{\s*id: ID!\s*\}/g,
  'type User @key(fields: "id") @extends {\n  id: ID! @external\n}'
);

console.log('Composing supergraph with routing via host.docker.internal...');
const result = composeServices([
  {
    name: 'identity',
    url: 'http://host.docker.internal:4001/graphql',
    typeDefs: parse(identitySchema),
  },
  {
    name: 'catalog',
    url: 'http://host.docker.internal:4002/graphql',
    typeDefs: parse(catalogSchema),
  },
  {
    name: 'bidding',
    url: 'http://host.docker.internal:4003/query',
    typeDefs: parse(biddingSchema),
  }
]);

if (result.errors && result.errors.length > 0) {
  console.error('Composition errors:');
  result.errors.forEach(err => console.error(err.message));
  process.exit(1);
}

const supergraphSchema = result.supergraphSdl;
const outputDir = path.join(__dirname, '../infra/router');
if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}
fs.writeFileSync(path.join(outputDir, 'supergraph.graphql'), supergraphSchema);
console.log('Supergraph successfully composed to src/infra/router/supergraph.graphql');
