import { Component } from '@angular/core'; 

// Provides common directives/pipes (like @if, @for, date, currency) used in templates.
import { CommonModule } from '@angular/common'; 

import {
  ReactiveFormsModule,  // Enables Reactive Forms features like formGroup and formControlName in the template.
  FormBuilder,          // Helps create FormGroup/FormControl objects in a shorter and cleaner way.
  Validators,           // Provides built-in validation rules like required, minlength, email, etc.
  AbstractControl,      // Base type for FormControl/FormGroup used mainly in custom validators.
  ValidationErrors,     // Represents the error object returned by a validator when validation fails.
  FormGroup             // Represents the complete form as a group of multiple form controls.
} from '@angular/forms';

@Component({
  selector: 'app-reacticeform-c',
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './reacticeform-c.html',
  styleUrl: './reacticeform-c.css',
})
export class ReacticeformC {
  
  // Holds the complete Reactive Form.
  // - Form structure + validation rules are defined here (code-first approach).
  registerForm: FormGroup;

  // Used only to display the final submitted form data on UI.
  // (We keep it null until the user submits a valid form.)
  submittedData: any = null;

  // Stores success message after successful form submission.
  successMessage: string = '';

  constructor(private formBuilder: FormBuilder) {

      // Create the form group using FormBuilder for clean and readable code.
      this.registerForm = this.formBuilder.group(
      {
        // Full Name validation:
        // 1) Required
        // 2) Minimum 3 characters
        fullName: ['', [Validators.required, Validators.minLength(3)]],

        // Email validation:
        // 1) Required
        // 2) Must be a valid email format
        email: ['', [Validators.required, Validators.email]],

        // Account Type:
        // Default value is "Personal"
        // We will apply GST rules only when user selects "Business"
        accountType: ['Personal', [Validators.required]],

        // GST Number: Dynamic Validator
        // No validators initially.
        // Validators will be dynamically added/removed when Account Type changes.
        gstNumber: [''],

        // Password validation:
        // 1) Required
        // 2) Minimum 6 characters
        password: ['', [Validators.required,  Validators.pattern(this.strongPasswordPattern)]],

        // Confirm Password validation: Form-level validator
        // Required (matching is handled by a form-level validator)
        confirmPassword: ['', [Validators.required]]
      },
      {
        // Form-level validator:
        // This validates multiple fields together.
        // Here we validate: password === confirmPassword
        validators: [this.passwordsMatchValidator]
      }
    );
  }

  // Getter Helpers
  // These getters make template code shorter and cleaner.
  // Example: fullName?.touched instead of registerForm.get('fullName')?.touched

  get fullName() { return this.registerForm.get('fullName'); }
  get email() { return this.registerForm.get('email'); }
  get accountType() { return this.registerForm.get('accountType'); }
  get gstNumber() { return this.registerForm.get('gstNumber'); }
  get password() { return this.registerForm.get('password'); }
  get confirmPassword() { return this.registerForm.get('confirmPassword'); }

  // Strong Password Pattern:
  // At least 8 characters, 1 uppercase, 1 lowercase, 1 number, and 1 special character.
  private readonly strongPasswordPattern: RegExp = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;

  // Custom Validator
  // Custom Form-Level Validator:
  // Ensures Password and Confirm Password are the same.
  // - If both values match => return null (valid)
  // - If mismatch => return { passwordMismatch: true } (invalid)
  private passwordsMatchValidator(control: AbstractControl): ValidationErrors | null {

    // Read both field values from the form group.
    const pwd = control.get('password')?.value;
    const cpwd = control.get('confirmPassword')?.value;

    // If user has not entered one of the fields yet,
    // do not show mismatch error.
    if (!pwd || !cpwd) return null;

    // Return error object only when values differ.
    return pwd === cpwd ? null : { passwordMismatch: true };
  }

  // Dynamic Validation: GST
  // Called when the user changes Account Type dropdown.
  // Rule:
  // - Personal => GST not required
  // - Business => GST required and must be exactly 15 characters
  onAccountTypeChange(): void {

    const selectedType = this.accountType?.value;

    if (selectedType === 'Business') {

      // Business account => GST must be provided
      this.gstNumber?.setValidators([
        Validators.required,
        Validators.minLength(15),
        Validators.maxLength(15)
      ]);

    } else {

      // Personal account => GST is not required
      this.gstNumber?.clearValidators();

      // clear GST value to avoid accidentally submitting old data
      this.gstNumber?.setValue('');
    }

    // IMPORTANT:
    // Whenever you add/remove validators dynamically,
    // you must refresh validation status.
    this.gstNumber?.updateValueAndValidity();
  }

  // Submit Handler
  // Called when user submits the form.
  // - If invalid => mark all fields touched (to show validation messages)
  // - If valid => store submitted data for display
  onSubmit(): void {
    debugger
    // Clear old success message on every submit attempt.
    this.successMessage = '';

    // If form is invalid, show errors on UI by marking all controls touched.
    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      return;
    }

    // Form is valid => capture the form values.
    this.submittedData = this.registerForm.value;

    // Set success message for UI
    this.successMessage = 'Registration successful! Your form has been submitted.';
  }
}
