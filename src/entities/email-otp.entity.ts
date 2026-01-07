import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn, Index, UpdateDateColumn } from "typeorm";
import { User } from "./user.entity.js";
import { EmailOtpPurpose, MAX_EMAIL_OTP_ATTEMPTS } from "../utils/constants.js";

@Entity('email_otps')
@Index('idx_email_otps_user_purpose', ['userId', 'purpose'], { unique: true })
export class EmailOtp {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ name: 'user_id' })
    userId: string

    @ManyToOne(() => User)
    @JoinColumn({ name: 'user_id' })
    user: User;

    @Column({ type: 'enum', enum: EmailOtpPurpose })
    purpose: EmailOtpPurpose;

    @Column({ name: 'otp_hash' })
    otpHash: string;

    @Column({ name: 'expires_at', type: 'timestamp' })
    expiresAt: Date;

    @Column({ default: 0 })
    attempts: number;

    @Column({ name: 'max_attempts', default: MAX_EMAIL_OTP_ATTEMPTS })
    maxAttempts: number;

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @Column({ name: 'used_at', type: 'timestamp', nullable: true, default: null })
    usedAt: Date | null;

    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt: Date;

    @Column({ name: 'last_sent_at', type: 'timestamp', nullable: true })
    lastSentAt: Date | null;
}