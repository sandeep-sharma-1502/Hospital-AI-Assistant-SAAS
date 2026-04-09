import prisma from "../config/prisma"
import { hashPassword } from "../utils/password"

async function main() {
  const password = await hashPassword("Sandeep086@")

  const existingAdmin = await prisma.adminUser.findUnique({
    where: {
      email: "sandeep08611@gmail.com"
    }
  })

  if (existingAdmin) {
    console.log("Admin already exists")
    return
  }

  await prisma.adminUser.create({
    data: {
      name: "Sandeep Sharma",
      email: "sandeep08611@gmail.com",
      passwordHash: password,
      role: "SUPER_ADMIN"
    }
  })

  console.log("Admin user created")
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })