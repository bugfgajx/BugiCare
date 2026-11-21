import {createDataSource} from '../src/config/data-source';
async function main() { const db=createDataSource(); await db.initialize(); try {await db.runMigrations(); console.log('BugiCare migrations applied.');} finally {await db.destroy();} }
main().catch(e=>{console.error(e.message);process.exitCode=1;});
