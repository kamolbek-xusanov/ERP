import { MigrationInterface, QueryRunner } from "typeorm";

export class DeparturesAndVoids1798456521637 implements MigrationInterface {
    name = 'DeparturesAndVoids1798456521637'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "group_departures" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "group_id" uuid NOT NULL, "student_id" uuid NOT NULL, "joined_at" TIMESTAMP WITH TIME ZONE NOT NULL, "left_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_cb63620206fda961032aff12c19" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_3bf8c9bea4853e93ae24e1187e" ON "group_departures" ("group_id", "student_id") `);
        await queryRunner.query(`ALTER TABLE "payments" ADD "voided_at" TIMESTAMP WITH TIME ZONE`);
        await queryRunner.query(`ALTER TABLE "payments" ADD "voided_by" uuid`);
        await queryRunner.query(`ALTER TABLE "payments" ADD "void_reason" text`);
        await queryRunner.query(`ALTER TABLE "group_departures" ADD CONSTRAINT "FK_1c45b44ffa82d5f45109b6d52aa" FOREIGN KEY ("group_id") REFERENCES "groups"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "group_departures" ADD CONSTRAINT "FK_178bcf7db673b89391495ed65bf" FOREIGN KEY ("student_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "group_departures" DROP CONSTRAINT "FK_178bcf7db673b89391495ed65bf"`);
        await queryRunner.query(`ALTER TABLE "group_departures" DROP CONSTRAINT "FK_1c45b44ffa82d5f45109b6d52aa"`);
        await queryRunner.query(`ALTER TABLE "payments" DROP COLUMN "void_reason"`);
        await queryRunner.query(`ALTER TABLE "payments" DROP COLUMN "voided_by"`);
        await queryRunner.query(`ALTER TABLE "payments" DROP COLUMN "voided_at"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_3bf8c9bea4853e93ae24e1187e"`);
        await queryRunner.query(`DROP TABLE "group_departures"`);
    }

}
