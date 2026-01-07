import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1767739372443 implements MigrationInterface {
    name = 'Migration1767739372443'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "email_otps" ADD "last_sent_at" TIMESTAMP`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "email_otps" DROP COLUMN "last_sent_at"`);
    }

}
