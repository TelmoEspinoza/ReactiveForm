import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  ReactiveFormsModule,        // Enables Reactive Forms directives: [formGroup], formControlName, formGroupName etc.
  FormBuilder,                // Helper service to build FormGroup objects with clean syntax
  FormGroup,                  // Represents a group of related form controls (perfect for sections)
  Validators,                 // Built-in validators: required, minlength, pattern, etc.
  AbstractControl,            // Base type for FormControl/FormGroup/FormArray (used in custom validators)
  ValidationErrors,           // Standard type for returning error objects from custom validators
  ValidatorFn                 // Type alias for a custom validator function
} from '@angular/forms';
@Component({
  selector: 'app-form-group',
   imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './form-group.html',
  styleUrl: './form-group.css',
})
export class FormGroupC {

  // Parent Form: Seller Registration 
  // This parent form holds 4 "sections", each represented as a nested FormGroup.
  // Why nested groups?
  // - Cleaner structure: each section is independent
  // - Easy validation: section-wise validation messages
  // - Easy reset: reset one section without touching others
  sellerRegistrationForm: FormGroup;

  // Stores the final submitted data (for showing JSON preview after submit)
  submittedSellerData: any = null;

  // Dropdown values (in real projects, these usually come from an API)
  businessTypeOptions = ['Individual', 'Proprietorship', 'Company'] as const;
  categoryOptions = ['Electronics', 'Fashion', 'Home & Kitchen', 'Books', 'Grocery'] as const;

  constructor(private formBuilder: FormBuilder) {

    // Build parent form with nested FormGroups (sections)
    this.sellerRegistrationForm = this.formBuilder.group({

      // SECTION 1: BUSINESS DETAILS
      businessDetails: this.formBuilder.group(
        {
          // Drives GSTIN requirement: Company/Proprietorship must provide GSTIN
          businessType: ['Individual', Validators.required],

          // Legal name as per PAN/GST/Company registration
          legalBusinessName: ['', [Validators.required, Validators.minLength(3)]],

          // Store name shown to customers (branding)
          storeDisplayName: ['', [Validators.required, Validators.minLength(3)]],

          // Seller category selection
          sellingCategory: ['', Validators.required],

          // GSTIN is conditionally required (validators will be added dynamically)
          gstin: ['']
        },
        {
          // Section-level validation = rules that require multiple fields together
          validators: [this.businessDetailsSectionValidator()]
        }
      ),

      // SECTION 2: KYC DETAILS
      kycDetails: this.formBuilder.group(
        {
          // PAN format in India: ABCDE1234F
          panNumber: ['', [Validators.required, Validators.pattern(/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/)]],

          // Last 4 digits for basic verification scenario
          aadhaarLast4Digits: ['', [Validators.required, Validators.pattern(/^\d{4}$/)]],

          // Mandatory consent checkbox (must be checked)
          isKycConsentGiven: [false, Validators.requiredTrue]
        },
        {
          validators: [this.kycDetailsSectionValidator()]
        }
      ),

      // SECTION 3: BANK / PAYOUT DETAILS
      bankPayoutDetails: this.formBuilder.group(
        {
          // Account name should match bank passbook
          bankAccountHolderName: ['', [Validators.required, Validators.minLength(3)]],

          // Account number length varies by banks; keep a practical range
          bankAccountNumber: ['', [Validators.required, Validators.pattern(/^\d{9,18}$/)]],

          // Confirm account number to avoid payout failures due to wrong entry
          confirmBankAccountNumber: ['', [Validators.required, Validators.pattern(/^\d{9,18}$/)]],

          // IFSC format: HDFC0001234
          ifscCode: ['', [Validators.required, Validators.pattern(/^[A-Z]{4}0[A-Z0-9]{6}$/)]]
        },
        {
          validators: [this.bankPayoutSectionValidator()]
        }
      ),

      // SECTION 4: PICKUP ADDRESS
      pickupAddressDetails: this.formBuilder.group(
        {
          pickupAddressLine1: ['', [Validators.required, Validators.minLength(5)]],
          pickupCity: ['', [Validators.required, Validators.minLength(2)]],
          pickupState: ['', [Validators.required, Validators.minLength(2)]],
          pickupPincode: ['', [Validators.required, Validators.pattern(/^\d{6}$/)]],

          // Courier pickup consent (required)
          isPickupConsentGiven: [false, Validators.requiredTrue]
        },
        {
          validators: [this.pickupAddressSectionValidator()]
        }
      )
    });

    // Apply dynamic validation rules (GSTIN required/optional based on business type)
    this.applyBusinessTypeBasedGstinRules(); 
  }

  
  // Section Getters (cleaner code in template and component)
  get businessDetailsGroup(): FormGroup {
    return this.sellerRegistrationForm.get('businessDetails') as FormGroup;
  }

  get kycDetailsGroup(): FormGroup {
    return this.sellerRegistrationForm.get('kycDetails') as FormGroup;
  }

  get bankPayoutDetailsGroup(): FormGroup {
    return this.sellerRegistrationForm.get('bankPayoutDetails') as FormGroup;
  }
  
  get pickupAddressDetailsGroup(): FormGroup {
    return this.sellerRegistrationForm.get('pickupAddressDetails') as FormGroup;
  }

  // Dynamic Validation: Make GSTIN required ONLY for certain Business Types
  // Real marketplace onboarding rule:
  // - Individual sellers: GSTIN may be optional
  // - Proprietorship / Company sellers: GSTIN is mandatory and must be valid
  //
  // Why do we need this method?
  // - A section validator can only "report" errors at the group level.
  // - Here we must actually CHANGE the GSTIN field rules (Validators.required / pattern)
  //   whenever the user changes the Business Type dropdown.
  private applyBusinessTypeBasedGstinRules(): void {

    // We need two controls:
    // 1) businessTypeControl  -> the "driver" control (dropdown)
    // 2) gstinControl         -> the "dependent" control (validators change)
    const businessTypeControl = this.businessDetailsGroup.get('businessType');
    const gstinControl = this.businessDetailsGroup.get('gstin');

    // SAFETY CHECK
    // In your current form, these controls exist, so this will almost never fail. 
    // But this check protects you in real projects when:
    // - someone renames 'gstin' to something else but forgets to update get('gstin')
    // Without this check, calling gstinControl.clearValidators() would throw
    // "Cannot read properties of null" and crash the page.
    if (!businessTypeControl || !gstinControl) {
      return; // Exit early to avoid runtime errors
    }

    // SUBSCRIBE to business type changes
    // valueChanges emits the latest selected value whenever user changes the dropdown (Individual / Proprietorship / Company).
    // Each time it emits, we update GSTIN validators.
    businessTypeControl.valueChanges.subscribe((selectedBusinessType: string) => {

      // 1) Remove old validators first.
      //    This is required because user may switch like:
      //    Company -> Individual -> Company.
      //    If we don't clear, GSTIN may remain "required" even for Individual.
      gstinControl.clearValidators();

      // 2) Add validators ONLY when GSTIN should be mandatory.
      const isGstinMandatory =
        selectedBusinessType === 'Proprietorship' || selectedBusinessType === 'Company';

      if (isGstinMandatory) {
        gstinControl.setValidators([
          Validators.required, // GSTIN must be entered
          // GSTIN structural format check (example: 22AAAAA0000A1Z5)
          Validators.pattern(/^\d{2}[A-Z]{5}\d{4}[A-Z]{1}[A-Z\d]{1}Z[A-Z\d]{1}$/)
        ]);
      }

      // 3) Recalculate GSTIN validation after changing validators.
      //    This updates:
      //    - gstinControl.valid / invalid
      //    - gstinControl.errors
      //    - UI messages and is-invalid class bindings
      //
      // emitEvent:false prevents unnecessary extra events / loops.
      gstinControl.updateValueAndValidity({ emitEvent: false });
    });

    // INITIAL RUN (important)
    // On page load, businessType already has a default value ("Individual").
    // But the subscription runs only when the value changes.
    // So we call our validator update once immediately to ensure GSTIN rules
    // match the default business type at startup.
    gstinControl.updateValueAndValidity({ emitEvent: false });
  }

  // Submit: Final step of registration
  onSubmit(): void {
    this.submittedSellerData = null;

    // If invalid, mark all fields touched so Bootstrap validation messages appear
    if (this.sellerRegistrationForm.invalid) {
      this.sellerRegistrationForm.markAllAsTouched();
      return;
    }

    // Real app: send payload to API
    this.submittedSellerData = this.sellerRegistrationForm.value;
    console.log(this.submittedSellerData);
  }

  // Reset only one section (real onboarding convenience feature)
  resetSection(sectionName: 'businessDetails' | 'kycDetails' | 'bankPayoutDetails' | 'pickupAddressDetails'): void {

    (this.sellerRegistrationForm.get(sectionName) as FormGroup).reset();

    // Restore defaults when resetting Business section (so GST rule is applied correctly)
    if (sectionName === 'businessDetails') {
      // patchValue will mark the default value of businessType as Individual
      this.businessDetailsGroup.patchValue({ businessType: 'Individual', sellingCategory: '' });
    }
  }

  // SECTION VALIDATOR 1: BUSINESS DETAILS (cross-field rules)
  private businessDetailsSectionValidator(): ValidatorFn {
    return (sectionGroup: AbstractControl): ValidationErrors | null => {

      const legalBusinessName = sectionGroup.get('legalBusinessName')?.value?.toString().trim().toLowerCase() ?? '';
      const storeDisplayName = sectionGroup.get('storeDisplayName')?.value?.toString().trim().toLowerCase() ?? '';
      const businessType = sectionGroup.get('businessType')?.value?.toString().trim() ?? '';

      // Branding rule: store display name must be different from legal name
      if (legalBusinessName && storeDisplayName && legalBusinessName === storeDisplayName) {
        return { storeNameShouldDifferFromLegalName: true };
      }

      // Company naming hint: encourage registered company naming style
      if (businessType === 'Company' && legalBusinessName) {
        const looksLikeRegisteredCompany =
          legalBusinessName.includes('pvt') ||
          legalBusinessName.includes('ltd') ||
          legalBusinessName.includes('llp') ||
          legalBusinessName.includes('limited');

        if (!looksLikeRegisteredCompany) {
          return { companyNameMustLookRegistered: true };
        }
      }

      return null;
    };
  }

  // SECTION VALIDATOR 2: KYC DETAILS
  private kycDetailsSectionValidator(): ValidatorFn {
    return (sectionGroup: AbstractControl): ValidationErrors | null => {

      const panNumber = sectionGroup.get('panNumber')?.value?.toString().trim().toUpperCase() ?? '';
      const isKycConsentGiven = sectionGroup.get('isKycConsentGiven')?.value === true;

      // Rule: Consent should not be considered valid if PAN is not complete
      if (isKycConsentGiven && panNumber.length !== 10) {
        return { panMustBeValidBeforeConsent: true };
      }

      return null;
    };
  }

  // SECTION VALIDATOR 3: BANK PAYOUT DETAILS
  private bankPayoutSectionValidator(): ValidatorFn {
    return (sectionGroup: AbstractControl): ValidationErrors | null => {

      const bankAccountNumber = sectionGroup.get('bankAccountNumber')?.value?.toString().trim() ?? '';
      const confirmBankAccountNumber = sectionGroup.get('confirmBankAccountNumber')?.value?.toString().trim() ?? '';

      // Rule: Account number must match confirm account number
      if (bankAccountNumber && confirmBankAccountNumber && bankAccountNumber !== confirmBankAccountNumber) {
        return { bankAccountNumbersDoNotMatch: true };
      }

      return null;
    };
  }

  // SECTION VALIDATOR 4: PICKUP ADDRESS
  private pickupAddressSectionValidator(): ValidatorFn {
    return (sectionGroup: AbstractControl): ValidationErrors | null => {

      const pickupPincode = sectionGroup.get('pickupPincode')?.value?.toString().trim() ?? '';
      const pickupState = sectionGroup.get('pickupState')?.value?.toString().trim().toLowerCase() ?? '';

      // Demo realistic rule: Odisha pincodes generally start with 75 or 76
      const looksLikeOdishaPincode = pickupPincode.startsWith('75') || pickupPincode.startsWith('76');

      if (pickupPincode.length === 6 && looksLikeOdishaPincode && pickupState && pickupState !== 'odisha') {
        return { pickupPincodeStateMismatch: true };
      }

      return null;
    };
  }

  //Reset all
  resetAll(): void {
    // Reset the full form AND set the default Business Type back to Individual
    this.sellerRegistrationForm.reset({
      businessDetails: {
        businessType: 'Individual',
        sellingCategory: '' 
      }
    });

    // Clear the submitted JSON preview too
    this.submittedSellerData = null;
  }
}
