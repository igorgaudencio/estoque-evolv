import { PrismaClient } from '@prisma/client';
import * as argon2 from 'argon2';
const db = new PrismaClient();
async function main() {
 const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
 const password = process.env.ADMIN_PASSWORD;
 if (!email || !password || password.length < 12) throw new Error('ADMIN_EMAIL e ADMIN_PASSWORD (mínimo 12 caracteres) são obrigatórios');
 if (await db.user.count()) throw new Error('Administrador já existe; seed não altera credenciais');
 await db.user.create({data:{email,passwordHash:await argon2.hash(password,{type:argon2.argon2id})}});
}
main().finally(()=>db.$disconnect());
