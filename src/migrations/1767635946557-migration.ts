import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1767635946557 implements MigrationInterface {
    name = 'Migration1767635946557'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "email_otps" ADD "used_at" TIMESTAMP`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "email_otps" DROP COLUMN "used_at"`);
    }

}
