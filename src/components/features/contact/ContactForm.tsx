'use client';

import * as React from 'react';
import { CheckCircle2, AlertCircle, Send } from 'lucide-react';
import type { Dictionary } from '@/i18n';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';

interface ContactFormProps {
  dict: Dictionary;
  initialSubject?: string;
}

interface FormFields {
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
}

type FieldErrors = Partial<Record<keyof FormFields, string>>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function ContactForm({ dict, initialSubject = '' }: ContactFormProps) {
  const [fields, setFields] = React.useState<FormFields>({
    name: '',
    email: '',
    phone: '',
    subject: initialSubject,
    message: '',
  });
  const [errors, setErrors] = React.useState<FieldErrors>({});
  const [formError, setFormError] = React.useState<string | null>(null);
  const [submitted, setSubmitted] = React.useState(false);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFields((prev) => ({ ...prev, [name]: value }));
    if (errors[name as keyof FormFields]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
    if (formError) setFormError(null);
  };

  const validate = (): FieldErrors => {
    const nextErrors: FieldErrors = {};
    if (!fields.name.trim()) nextErrors.name = dict.contact.errorRequired;
    if (!fields.email.trim()) {
      nextErrors.email = dict.contact.errorRequired;
    } else if (!EMAIL_PATTERN.test(fields.email.trim())) {
      nextErrors.email = dict.contact.errorEmail;
    }
    if (!fields.subject.trim()) nextErrors.subject = dict.contact.errorRequired;
    if (!fields.message.trim()) {
      nextErrors.message = dict.contact.errorRequired;
    } else if (fields.message.trim().length < 10) {
      nextErrors.message = dict.contact.errorMessageLength;
    }
    return nextErrors;
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setFormError(dict.contact.errorRequired);
      return;
    }

    setErrors({});
    setFormError(null);
    setSubmitted(true);
  };

  const handleReset = () => {
    setFields({ name: '', email: '', phone: '', subject: '', message: '' });
    setErrors({});
    setFormError(null);
    setSubmitted(false);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-2xl">{dict.contact.formTitle}</CardTitle>
        <CardDescription>{dict.contact.formSubtitle}</CardDescription>
      </CardHeader>

      <CardContent>
        {submitted ? (
          <div
            role="status"
            aria-live="polite"
            className="rounded-2xl border border-success/25 bg-success-soft p-6 sm:p-8 text-center space-y-4"
          >
            <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-success text-success-foreground">
              <CheckCircle2 className="size-7" aria-hidden="true" />
            </div>
            <p className="text-base font-semibold text-success-soft-foreground leading-relaxed">
              {dict.contact.success}
            </p>
            <Button variant="outline" onClick={handleReset}>
              {dict.contact.sendAnother}
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            {formError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-destructive/25 bg-destructive-soft px-4 py-3 text-sm font-medium text-destructive-soft-foreground"
              >
                <AlertCircle className="size-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{formError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="contact-name">
                  {dict.contact.name} <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="contact-name"
                  name="name"
                  autoComplete="name"
                  placeholder={dict.contact.namePlaceholder}
                  value={fields.name}
                  onChange={handleChange}
                  aria-invalid={Boolean(errors.name)}
                  aria-describedby={errors.name ? 'contact-name-error' : undefined}
                />
                {errors.name && (
                  <p id="contact-name-error" className="text-xs font-medium text-destructive">
                    {errors.name}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="contact-email">
                  {dict.contact.email} <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="contact-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  dir="ltr"
                  placeholder={dict.contact.emailPlaceholder}
                  value={fields.email}
                  onChange={handleChange}
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={errors.email ? 'contact-email-error' : undefined}
                />
                {errors.email && (
                  <p id="contact-email-error" className="text-xs font-medium text-destructive">
                    {errors.email}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="contact-phone">{dict.contact.phone}</Label>
                <Input
                  id="contact-phone"
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  dir="ltr"
                  placeholder={dict.contact.phonePlaceholder}
                  value={fields.phone}
                  onChange={handleChange}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="contact-subject">
                  {dict.contact.subject} <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="contact-subject"
                  name="subject"
                  placeholder={dict.contact.subjectPlaceholder}
                  value={fields.subject}
                  onChange={handleChange}
                  aria-invalid={Boolean(errors.subject)}
                  aria-describedby={
                    errors.subject ? 'contact-subject-error' : undefined
                  }
                />
                {errors.subject && (
                  <p id="contact-subject-error" className="text-xs font-medium text-destructive">
                    {errors.subject}
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="contact-message">
                {dict.contact.message} <span className="text-destructive">*</span>
              </Label>
              <Textarea
                id="contact-message"
                name="message"
                placeholder={dict.contact.messagePlaceholder}
                value={fields.message}
                onChange={handleChange}
                className="min-h-36 resize-y"
                aria-invalid={Boolean(errors.message)}
                aria-describedby={
                  errors.message ? 'contact-message-error' : undefined
                }
              />
              {errors.message && (
                <p id="contact-message-error" className="text-xs font-medium text-destructive">
                  {errors.message}
                </p>
              )}
            </div>

            <Button type="submit" variant="default" size="lg" className="w-full">
              <Send className="size-4" aria-hidden="true" />
              <span>{dict.contact.send}</span>
            </Button>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
