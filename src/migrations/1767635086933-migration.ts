import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1767635086933 implements MigrationInterface {
    name = 'Migration1767635086933'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "refresh_tokens" ADD "last_used_at" TIMESTAMP`);
        await queryRunner.query(`CREATE TYPE "public"."email_otps_purpose_enum" AS ENUM('VERIFY_EMAIL', 'RESET_PASSWORD')`);
        await queryRunner.query(`ALTER TABLE "email_otps" ADD "purpose" "public"."email_otps_purpose_enum" NOT NULL`);
        await queryRunner.query(`ALTER TABLE "email_otps" ADD "updated_at" TIMESTAMP NOT NULL DEFAULT now()`);
        await queryRunner.query(`CREATE INDEX "idx_email_otps_user_purpose" ON "email_otps" ("user_id", "purpose", "created_at") `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."idx_email_otps_user_purpose"`);
        await queryRunner.query(`ALTER TABLE "email_otps" DROP COLUMN "updated_at"`);
        await queryRunner.query(`ALTER TABLE "email_otps" DROP COLUMN "purpose"`);
        await queryRunner.query(`DROP TYPE "public"."email_otps_purpose_enum"`);
        await queryRunner.query(`ALTER TABLE "refresh_tokens" DROP COLUMN "last_used_at"`);
    }

}
