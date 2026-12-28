import { MigrationInterface, QueryRunner } from "typeorm";

export class DropCredentialEnc1798439766223 implements MigrationInterface {
    name = 'DropCredentialEnc1798439766223'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "credential_enc"`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "users" ADD "credential_enc" text`);
    }

}
