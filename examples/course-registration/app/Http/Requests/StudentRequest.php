<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StudentRequest extends FormRequest
{
    /** Everyone may: this example has no login. */
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name' => ['bail', 'required', 'string', 'max:80', Rule::unique('students')->where('phone', $this->string('phone')->toString())->ignore($this->route('student'))],
            'contact' => ['nullable', 'string', 'max:80'],
            'phone' => ['bail', 'required', 'string', 'max:30', 'regex:/^[\d\s()+.\/-]*\d[\d\s()+.\/-]*$/'],
            'email' => ['nullable', 'string', 'email', 'max:120'],
            'language' => ['required', Rule::in(config('centre.languages'))],
        ];
    }

    public function messages(): array
    {
        return [
            'name.required' => 'Enter a name.',
            'name.unique' => 'A student with this name and telephone number is already in the list.',
            'phone.required' => 'Enter a telephone number.',
            'phone.regex' => 'Enter a telephone number with digits.',
            'email.email' => 'Enter a valid email address, or leave it empty.',
            'language.*' => 'Choose a language.',
        ];
    }
}
