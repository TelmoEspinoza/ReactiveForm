// Angular core: provides the Component decorator to define an Angular component
import { Component } from '@angular/core';

// CommonModule: gives access to common directives/pipes/json
import { CommonModule } from '@angular/common';

// Reactive Forms APIs
import {
  // Base type for all form controls (FormControl, FormGroup, FormArray)
  // Useful when you want to write generic helper methods like showError(control: AbstractControl)
  AbstractControl,

  // Represents an array of controls (dynamic list of inputs)
  // Example: Skills list, Addresses list
  FormArray,

  // Helps build FormGroup / FormControl / FormArray with less code
  // Example: this.formBuilder.group({ ... })
  FormBuilder,

  // Represents a single form input
  // Example: one Skill textbox (string value)
  FormControl,

  // Represents a group of related controls (object-like structure)
  // Example: Basic Information group or a single Address block
  FormGroup,

  // Module that enables Reactive Forms features like formGroup, formControlName, formArrayName
  // Must be imported in standalone component imports: [ReactiveFormsModule]
  ReactiveFormsModule,

  // Built-in validators (required, minlength, pattern, email, etc.)
  Validators
} from '@angular/forms';

@Component({
  selector: 'app-form-array-demo',
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './form-array-demo.html',
  styleUrl: './form-array-demo.css',
})
export class FormArrayDemo {

  // Main Reactive Form (Root FormGroup)
  // This contains:
  //  1) employeeBasicInformation (FormGroup)
  //  2) employeeSkills (FormArray of FormControl)
  //  3) employeeAddresses (FormArray of FormGroup)
  employeeRegistrationForm: FormGroup;

  // Controls when validation errors should be displayed on UI.
  // We do NOT want to show errors immediately on page load.
  // Errors should show when:
  //  - User touches a control, OR
  //  - User clicks Submit (submit attempt)
  isSubmitAttempted = false;

  // Demo only:
  // After successful submit, we store the form value here
  // and show it in the UI using JSON.
  // (In real projects, you send this to an API)
  submittedEmployeeData: any = null;

  constructor(private formBuilder: FormBuilder) {

    // STEP 1: Create the complete form structure
    this.employeeRegistrationForm = this.formBuilder.group({

      // A) Basic Information (Fixed fields)
      // FormGroup is perfect here because these fields are NOT dynamic.
      employeeBasicInformation: this.formBuilder.group({
        firstName: ['', [Validators.required, Validators.minLength(2)]],
        lastName: ['', [Validators.required, Validators.minLength(2)]],
        email: ['', [Validators.required, Validators.email]],
        mobile: ['', [Validators.required, Validators.pattern('^[0-9]{10}$')]]
      }),

      // B) Skills (Dynamic list)
      // Example: Angular, TypeScript, SQL etc.
      // We use FormArray because user can add/remove skills.
      // Each row is a simple text input -> FormControl.
      employeeSkills: this.formBuilder.array([]),

      // C) Addresses (Dynamic list of objects)
      // We use FormArray because user can add/remove address blocks.
      // Each row has multiple fields -> FormGroup.
      employeeAddresses: this.formBuilder.array([])
    });

    // STEP 2: Add one default row in Skills and Addresses
    // Why?
    //  - Business rule: At least 1 skill and 1 address must exist.
    //  - Better UX: user sees inputs immediately without clicking Add.
    this.addEmployeeSkill();
    this.addEmployeeAddress();
  }

  // GETTERS: Shortcuts for FormArrays (clean and readable)
  // Returns the Skills FormArray.
  // Each item inside this array is a FormControl.
  get employeeSkillsFormArray(): FormArray {
    return this.employeeRegistrationForm.get('employeeSkills') as FormArray;
  }

  // Returns the Addresses FormArray.
  // Each item inside this array is a FormGroup (address object).
  get employeeAddressesFormArray(): FormArray {
    return this.employeeRegistrationForm.get('employeeAddresses') as FormArray;
  }

  // SKILLS: FormArray of FormControl
  // Adds a new Skill input row.
  // Skill is required, so we attach Validators.required.
  addEmployeeSkill(): void {
    const skillFormControl = new FormControl('', Validators.required);
    this.employeeSkillsFormArray.push(skillFormControl);
  }

  // Removes a Skill row by index.
  // Rule: At least 1 skill must remain.
  // So when there is only 1 skill left, we do nothing.
  removeEmployeeSkill(index: number): void {
    if (this.employeeSkillsFormArray.length === 1) 
      return; // keep minimum 1
    this.employeeSkillsFormArray.removeAt(index);
  }

  // ADDRESSES: FormArray of FormGroup
  // Adds a new Address block.
  // Each address is a FormGroup because it contains multiple fields.
  // All fields are required, and pinCode must be 6 digits.
  addEmployeeAddress(): void {
    // Create a new Address FormGroup (one address "row")
    const addressFormGroup = this.formBuilder.group({
      addressType: ['Home', Validators.required],
      street: ['', Validators.required],
      city: ['', Validators.required],
      state: ['', Validators.required],
      pinCode: ['', [Validators.required, Validators.pattern('^[0-9]{6}$')]],
      isPrimary: [false] // optional checkbox
    });

    // Push it into the FormArray
    this.employeeAddressesFormArray.push(addressFormGroup);
  }

  // Removes an Address block by index.
  // Rule: At least 1 address must remain.
  removeEmployeeAddress(index: number): void {
    if (this.employeeAddressesFormArray.length === 1) 
      return; // keep minimum 1
    this.employeeAddressesFormArray.removeAt(index);
  }

  // VALIDATION DISPLAY POLICY (Component-driven)
  // Returns true when validation error UI should be shown for a control.
  // We show errors when:
  //  - control is invalid AND user has touched it, OR
  //  - control is invalid AND user has clicked Submit
  // This prevents showing red errors immediately when page loads.
  showError(control: AbstractControl | null): boolean {
    if (!control) 
      return false;

    return control.invalid && (control.touched || this.isSubmitAttempted);
  }

  // SUBMIT
  // Submit handler:
  // 1) Mark submit attempt true => errors become visible
  // 2) If form is invalid => mark all controls touched and stop
  // 3) If valid => store form data (demo) / send to API (real app)
  onSubmitEmployeeForm(): void {

    this.submittedEmployeeData = null;
    this.isSubmitAttempted = true;

    // If invalid, show errors and prevent submission
    if (this.employeeRegistrationForm.invalid) {
      this.employeeRegistrationForm.markAllAsTouched();
      return;
    }

    // Valid form: collect data
    this.submittedEmployeeData = this.employeeRegistrationForm.value;
  }

  // RESET
  // Reset handler:
  // 1) Clears submitted output
  // 2) Turns off submit attempt flag (so errors disappear)
  // 3) Resets form values
  // 4) Clears dynamic FormArrays (skills & addresses)
  // 5) Adds back 1 default row in each (minimum 1 rule + better UX)
  
  onResetEmployeeForm(): void {

    this.submittedEmployeeData = null;
    this.isSubmitAttempted = false;

    // Reset all form fields
    this.employeeRegistrationForm.reset();

    // Clear dynamic lists
    this.employeeSkillsFormArray.clear();
    this.employeeAddressesFormArray.clear();

    // Add back 1 default row each
    this.addEmployeeSkill();
    this.addEmployeeAddress();
  }
}
