import { AbstractControl, ValidationErrors } from "@angular/forms";

export function differentAccounts(group: AbstractControl): ValidationErrors | null {
    //AbstractControl suele ser FormGroup 
    const origin = group.get('origin')?.value;
    const destination = group.get('destination')?.value;
    return origin && destination && origin === destination ? {sameAccount: true} : null;
}