import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn } from "typeorm";
import { User } from "./user.entity.js";

@Entity('email_otps')
export class EmailOtp {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ name: 'user_id' })
    userId: string

    //TODO: why many to many? one to one?
    @ManyToOne(() => User)
    @JoinColumn({ name: 'user_id' })
    user: User;

    @Column({ name: 'otp_hash' })
    otphash: string;

    @Column({ name: 'expires_at', type: 'timestamp' })
    expriesAt: Date;

    @Column({ default: 0 })
    attempts: number;

    @Column({ name: 'max_attempts', default: 5 })
    maxAttempts: number;

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;
}