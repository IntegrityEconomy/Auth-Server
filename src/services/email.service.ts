import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import * as nodemailer from 'nodemailer';

@Injectable()
export class EmailService {
    //TODO: move to kafka queue

    private readonly logger = new Logger(EmailService.name);
    private readonly transporter: nodemailer.Transporter;
    
    constructor(
        private readonly configService: ConfigService
    ) { 
        this.transporter = nodemailer.createTransport({
            host: this.configService.get('SMTP_HOST', 'smtp.ionos.com'),
            port: this.configService.get<number>('SMTP_PORT', 465),
            secure: this.configService.get<boolean>('SMTP_SECURE', true),
            auth: {
              user: this.configService.get('SMTP_USER'),
              pass: this.configService.get('SMTP_PASS'),
            },
          });
    }
  
    async sendOtpEmail(email: string, otp: string): Promise<void> {
      const fromEmail = this.configService.get('SMTP_FROM', 'noreply@zentrais.com');
      const appName = 'Zentrais';
  
      const subject = `${appName} - Email Verification Code`;
  
      const htmlContent = this.getOtpEmailTemplate(otp, appName);
  
      try {
        await this.transporter.sendMail({
          from: `"${appName}" <${fromEmail}>`,
          to: email,
          subject,
          html: htmlContent,
          text: `Your ${appName} verification code is: ${otp}. This code will expire in 5 minutes.`,
        });
  
        this.logger.log(`OTP email sent successfully to ${email}`);
      } catch (error) {
        this.logger.error(`Failed to send OTP email to ${email}:`, error);
        throw new Error('Failed to send email. Please try again later.');
      }
    }
  
    private getOtpEmailTemplate(otp: string, appName: string): string {
      const purposeText =  'verify your email address' ;
  
      return `
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Verification Code</title>
          </head>
          <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="background-color: #f4f4f4; padding: 20px; border-radius: 5px;">
              <h2 style="color: #2c3e50; margin-top: 0;">${appName} Verification Code</h2>
              <p>Hello,</p>
              <p>Use the following code to ${purposeText}:</p>
              <div style="background-color: #ffffff; border: 2px dashed #3498db; border-radius: 5px; padding: 20px; text-align: center; margin: 20px 0;">
                <h1 style="color: #3498db; font-size: 32px; letter-spacing: 5px; margin: 0;">${otp}</h1>
              </div>
              <p>This code will expire in <strong>5 minutes</strong>.</p>
              <p>If you didn't request this code, please ignore this email.</p>
              <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
              <p style="color: #7f8c8d; font-size: 12px;">This is an automated message, please do not reply.</p>
            </div>
          </body>
        </html>
      `;
    }
}