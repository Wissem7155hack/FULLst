// Petit outil pour "voir la base" sans MongoDB Compass ni mongosh.
//
// Utilisation :
//   npm run db:view              -> liste les collections + nombre de documents
//   npm run db:view -- users     -> affiche les utilisateurs (sans mot de passe)
//   npm run db:view -- tasks     -> affiche les tâches
//   npm run db:view -- tasks 5   -> affiche 5 tâches max
//
// Lit MONGO_URI depuis backend/.env
import dotenv from "dotenv";
import mongoose from "mongoose";

dotenv.config();

const [collectionArg, limitArg] = process.argv.slice(2);
const limit = Number(limitArg) || 20;

const main = async () => {
  await mongoose.connect(process.env.MONGO_URI);
  const db = mongoose.connection.db;

  const collections = await db.listCollections().toArray();

  if (!collectionArg) {
    console.log(`\nBase : ${db.databaseName}\n`);
    for (const c of collections) {
      const count = await db.collection(c.name).countDocuments();
      console.log(`  ${c.name.padEnd(20)} ${count} document(s)`);
    }
    console.log(`\nAstuce : npm run db:view -- users   (ou tasks)\n`);
  } else {
    const docs = await db
      .collection(collectionArg)
      .find({}, { projection: { password: 0 } })
      .limit(limit)
      .toArray();
    console.log(`\n${collectionArg} (${docs.length} affiché(s)) :\n`);
    console.log(JSON.stringify(docs, null, 2));
  }

  await mongoose.disconnect();
};

main().catch((err) => {
  console.error("Erreur :", err.message);
  process.exit(1);
});
