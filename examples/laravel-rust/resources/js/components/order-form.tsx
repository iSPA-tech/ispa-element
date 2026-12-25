import { Form } from '@inertiajs/react';
import {
    IButton,
    ICheckbox,
    IDatePicker,
    IFormItem,
    IInput,
    IInputNumber,
    IModal,
    ISelect,
    ITextarea,
} from '@ispa-tech/element-react';
import { useState } from 'react';

const cities = [
    { value: 'hue', label: 'Hue' },
    { value: 'hanoi', label: 'Hanoi' },
];

export function OrderForm() {
    const [city, setCity] = useState<string>();
    const [day, setDay] = useState<Date | null>(null);
    const [guests, setGuests] = useState<number | null>(2);
    const [placed, setPlaced] = useState('');

    return (
        <>
            <Form action="/orders" method="post" onFlash={(flash) => setPlaced(String(flash.placed))}>
                {({ errors, processing }) => (
                    <>
                        <IFormItem label="Name" required error={errors.name}>
                            <IInput name="name" />
                        </IFormItem>
                        <IFormItem label="City" error={errors.city}>
                            <ISelect
                                name="city"
                                value={city}
                                onChange={setCity}
                                showSearch
                                allowClear
                                placeholder="Choose a city"
                                options={cities}
                            />
                        </IFormItem>
                        <IFormItem label="Day" htmlFor="day" error={errors.day}>
                            <IDatePicker id="day" name="day" value={day} onChange={setDay} />
                        </IFormItem>
                        <IFormItem label="Guests" htmlFor="guests" error={errors.guests}>
                            <IInputNumber
                                id="guests"
                                name="guests"
                                min={1}
                                max={12}
                                value={guests}
                                onChange={setGuests}
                            />
                        </IFormItem>
                        <IFormItem label="Note" error={errors.note}>
                            <ITextarea name="note" rows={3} />
                        </IFormItem>
                        <IFormItem>
                            <ICheckbox name="news">Send me the news</ICheckbox>
                        </IFormItem>
                        <IButton type="submit" variant="primary" loading={processing}>
                            Place the order
                        </IButton>
                    </>
                )}
            </Form>
            <IModal
                open={Boolean(placed)}
                title="The order is placed"
                onClose={() => setPlaced('')}
                onOk={() => setPlaced('')}
            >
                {placed}
            </IModal>
        </>
    );
}
