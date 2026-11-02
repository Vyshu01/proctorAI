import { prisma } from "./prisma.js";

async function cleanTestData() {
  console.log("🧹 Cleaning up student test data from Neon PostgreSQL...");

  // 1. Delete all violation logs
  const deletedViolations = await prisma.violationLog.deleteMany();
  console.log(`✅ Cleared ${deletedViolations.count} violation logs`);

  // 2. Delete all student exam attempts
  const deletedAttempts = await prisma.examAttempt.deleteMany();
  console.log(`✅ Cleared ${deletedAttempts.count} exam attempts`);

  // 3. Delete any email OTP entries
  const deletedOtps = await prisma.emailOtp.deleteMany();
  console.log(`✅ Cleared ${deletedOtps.count} OTP records`);

  // 4. Delete all students (keep only admin)
  const deletedStudents = await prisma.user.deleteMany({
    where: {
      role: {
        not: "admin",
      },
    },
  });
  console.log(`✅ Deleted ${deletedStudents.count} student test accounts`);

  // 5. Verify remaining users in DB
  const remainingUsers = await prisma.user.findMany({
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
    },
  });

  console.log("\n👤 Remaining Active Database Users:");
  console.table(remainingUsers);

  // 6. Verify Exams and Questions are untouched
  const examsCount = await prisma.exam.count();
  const questionsCount = await prisma.question.count();
  console.log(`\n📚 Exams preserved: ${examsCount} subjects`);
  console.log(`❓ Questions preserved: ${questionsCount} total questions (150/subject)`);

  console.log("\n✨ Database successfully cleaned of all testing data!");
}

cleanTestData()
  .catch((err) => {
    console.error("❌ Error cleaning test data:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
