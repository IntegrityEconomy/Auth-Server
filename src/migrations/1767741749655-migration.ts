import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1767741749655 implements MigrationInterface {
    name = 'Migration1767741749655'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."idx_email_otps_user_purpose"`);
        await queryRunner.query(`CREATE INDEX "idx_email_otps_user_purpose" ON "email_otps" ("user_id", "purpose") `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."idx_email_otps_user_purpose"`);
        await queryRunner.query(`CREATE INDEX "idx_email_otps_user_purpose" ON "email_otps" ("created_at", "purpose", "user_id") `);
    }

}
