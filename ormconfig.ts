import { DataSource } from 'typeorm';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { config } from 'dotenv';

config(); 


const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const isCompiled = __dirname.includes('dist');

const entitiesPath = join(__dirname, 'src', '**', `*.entity.${isCompiled ? 'js' : 'ts'}`);
const migrationsPath = join(__dirname, 'src','migrations', `*.${isCompiled ? 'js' : 'ts'}`);

export const AppDataSource = new DataSource({
  type: 'postgres',
  url: process.env.DATABASE_URL,
  entities: [entitiesPath],
  migrations: [migrationsPath],
  synchronize: false,
  migrationsTableName: 'migrations',
});
