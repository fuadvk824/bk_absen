import { Document, Page, Text, View, Image, StyleSheet } from '@react-pdf/renderer';

interface PayrollItem {
    id: number;
    name: string;
    keterangan?: string;
    amount: number;
}

interface Employee {
    name: string;
    employee_code: string;
    daily_salary: number;
}

interface Payroll {
    id: number;
    period_start: string;
    period_end: string;
    basic_salary: number;
    total_additions: number;
    total_deductions: number;
    net_salary: number;
    is_locked: 'bayar' | 'lunas';
}

interface Props {
    payroll: Payroll;
    employee: Employee;
    additions: PayrollItem[];
    deductions: PayrollItem[];
    totalWorkDays: number | null;
}

const styles = StyleSheet.create({
    page: {
        paddingTop: 35,
        paddingBottom: 40,
        paddingLeft: 45,
        paddingRight: 45,
        fontSize: 9,
        fontFamily: 'Helvetica',
        color: '#000000',
    },

    header: {
        flexDirection: 'row',
        alignItems: 'center',
        borderBottomWidth: 1.5,
        borderBottomColor: '#000000',
        paddingBottom: 8,
    },

    logoContainer: {
        width: 100,
        marginRight: 12,
    },

    logo: {
        width: 95,
        height: 50,
        objectFit: 'contain',
    },

    companySection: {
        flex: 1,
    },

    companyName: {
        fontSize: 16,
        fontWeight: 'bold',
        marginBottom: 4,
    },

    companyAddress: {
        fontSize: 8,
        marginBottom: 2,
    },

    slipSection: {
        width: 145,
        alignItems: 'flex-end',
    },

    slipTitle: {
        fontSize: 17,
        fontWeight: 'bold',
        marginBottom: 4,
    },

    period: {
        fontSize: 8,
        marginBottom: 2,
    },

    employeeSection: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 15,
        marginBottom: 15,
    },
    section: {
        width: '50%',
    },

    employeeRow: {
        flexDirection: 'row',
        minHeight: 13,
        fontWeight: 'bold',
    },

    employeeName: {
        width: 105,
        fontSize: 8,
    },

    employeeSeparator: {
        width: 8,
        fontSize: 8,
    },

    employeeValues: {
        flex: 1,
        flexDirection: 'row',
        fontSize: 8,
    },

    workDaysBox: {
        width: 105,
        borderWidth: 1,
        borderColor: '#000000',
        paddingTop: 5,
        paddingBottom: 5,
        paddingLeft: 10,
        paddingRight: 10,
        alignItems: 'center',
    },

    workDaysTitle: {
        fontSize: 8,
        textDecoration: 'underline',
        marginBottom: 5,
    },

    workDaysNumber: {
        fontSize: 12,
        fontWeight: 'bold',
    },

    tableHeader: {
        flexDirection: 'row',
        borderTopWidth: 1.5,
        borderBottomWidth: 1.5,
        borderTopColor: '#000000',
        borderBottomColor: '#000000',
        columnGap: 15,
        paddingTop: 6,
        paddingBottom: 6,
    },

    tableHeaderColumn: {
        width: '50%',
    },

    tableHeaderText: {
        fontSize: 9,
        fontWeight: 'bold',
    },

    columns: {
        flexDirection: 'row',
        columnGap: 15,
        paddingTop: 6,
        paddingBottom: 6,
    },

    column: {
        width: '50%',
    },

    itemRow: {
        flexDirection: 'row',
        minHeight: 13,
    },

    itemName: {
        width: 105,
        fontSize: 8,
    },

    itemSeparator: {
        width: 8,
        fontSize: 8,
    },

    itemAmount: {
        flex: 1,
        flexDirection: 'row',
        justifyContent: 'space-between',
        fontSize: 8,
    },

    emptyItem: {
        fontSize: 8,
    },

    totalSection: {
        flexDirection: 'row',
        borderTopWidth: 1.5,
        borderBottomWidth: 1.5,
        borderTopColor: '#000000',
        borderBottomColor: '#000000',
        columnGap: 15,
        paddingTop: 6,
        paddingBottom: 6,
    },

    totalColumn: {
        width: '50%',
        flexDirection: 'row',
        justifyContent: 'space-between',
    },

    totalLabel: {
        width: 105,
        fontSize: 8,
        fontWeight: 'bold',
    },

    totalAmount: {
        flex: 1,
        flexDirection: 'row',
        justifyContent: 'space-between',
        fontSize: 8,
    },

    bottomSection: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        columnGap: 15,
        marginTop: 25,
    },

    sectionTHP: {
        width: '50%',
        flexDirection: 'row',
        justifyContent: 'space-between',
    },

    takeHomePay: {
        width: 105,
    },

    takeHomeLabel: {
        fontSize: 9,
        fontWeight: 'bold',
    },

    takeHomeItalic: {
        fontSize: 8,
        fontStyle: 'italic',
        marginTop: 2,
    },

    takeHomeAmount: {
        flex: 1,
        flexDirection: 'row',
        justifyContent: 'space-between',
        fontSize: 9,
        fontWeight: 'bold',
    },

    signatureWrapper: {
        width: '50%',
        alignItems: 'flex-end',
    },
    signatureSection: {
        width: 100,
        alignItems: 'center',
        justifyContent: 'flex-end',
    },

    signatureText: {
        fontSize: 8,
    },

    signatureLogo: {
        height: 30,
        objectFit: 'contain',
        opacity: 0.9,
        marginTop: 5,
        marginBottom: 5,
        transform: 'rotate(-1deg)',
    },
});

const formatRupiah = (value: number) => new Intl.NumberFormat('id-ID').format(value);

const formatDate = (date: string) => {
    if (!date) return '-';

    const [year, month, day] = date.split('-');
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

    return `${day} ${months[Number(month) - 1]} ${year}`;
};

const formatPeriod = (date: string) => {
    if (!date) return '-';

    const [year, month] = date.split('-');
    const months = [
        'Januari',
        'Februari',
        'Maret',
        'April',
        'Mei',
        'Juni',
        'Juli',
        'Agustus',
        'September',
        'Oktober',
        'November',
        'Desember',
    ];

    return `${months[Number(month) - 1]} ${year}`;
};

export default function PayrollDocument({ payroll, employee, additions, deductions, totalWorkDays }: Props) {
    const totalPendapatan = additions.reduce((total, item) => total + Number(item.amount), 0);

    const totalPotongan = deductions.reduce((total, item) => total + Number(item.amount), 0);

    return (
        <Document>
            <Page size="A4" style={styles.page}>
                <View style={styles.header}>
                    <View style={styles.logoContainer}>
                        <Image src="/logo/logo_gaji.jpg" style={styles.logo} />
                    </View>

                    <View style={styles.companySection}>
                        <Text style={styles.companyName}>BISA KULAK DEPT. STORE</Text>

                        <Text style={styles.companyAddress}>
                            Jl. Raya Kepatihan No. 49, Kec. Menganti, Kab. Gresik, Jawa Timur
                        </Text>
                        <Text style={styles.companyAddress}>No. Telp 0821 4312 3910</Text>
                    </View>

                    <View style={styles.slipSection}>
                        <Text style={styles.slipTitle}>SLIP GAJI</Text>

                        <Text style={styles.period}>Periode {formatPeriod(payroll.period_start)}</Text>

                        <Text style={styles.period}>
                            {formatDate(payroll.period_start)} - {formatDate(payroll.period_end)}
                        </Text>
                    </View>
                </View>

                <View style={styles.employeeSection}>
                    <View style={styles.section}>
                        <View style={styles.employeeRow}>
                            <Text style={styles.employeeName}>Nama</Text>
                            <Text style={styles.employeeSeparator}>:</Text>
                            <View style={styles.employeeValues}>
                                <Text>{employee.name}</Text>
                            </View>
                        </View>
                        <View style={styles.employeeRow}>
                            <Text style={styles.employeeName}>ID</Text>
                            <Text style={styles.employeeSeparator}>:</Text>
                            <View style={styles.employeeValues}>
                                <Text>{employee.employee_code}</Text>
                            </View>
                        </View>
                        <View style={styles.employeeRow}>
                            <Text style={styles.employeeName}>Gaji Harian</Text>
                            <Text style={styles.employeeSeparator}>:</Text>
                            <View style={styles.employeeValues}>
                                <Text>Rp </Text>
                                <Text>{formatRupiah(Number(employee.daily_salary))}</Text>
                            </View>
                        </View>
                    </View>

                    <View style={styles.workDaysBox}>
                        <Text style={styles.workDaysTitle}>Jumlah Hari Kerja</Text>

                        <Text style={styles.workDaysNumber}>{totalWorkDays ?? '-'}</Text>
                    </View>
                </View>

                <View style={styles.tableHeader}>
                    <View style={styles.tableHeaderColumn}>
                        <Text style={styles.tableHeaderText}>PENDAPATAN</Text>
                    </View>

                    <View style={styles.tableHeaderColumn}>
                        <Text style={styles.tableHeaderText}>POTONGAN</Text>
                    </View>
                </View>

                <View style={styles.columns}>
                    <View style={styles.column}>
                        {additions.length > 0 ? (
                            additions.map((item) => (
                                <View key={item.id} style={styles.itemRow}>
                                    <Text style={styles.itemName}>{item.name}</Text>
                                    <Text style={styles.itemSeparator}>:</Text>
                                    <View style={styles.itemAmount}>
                                        <Text>Rp</Text>
                                        <Text>{formatRupiah(Number(item.amount))}</Text>
                                    </View>
                                </View>
                            ))
                        ) : (
                            <Text style={styles.emptyItem}>-</Text>
                        )}
                    </View>

                    <View style={styles.column}>
                        {deductions.length > 0 ? (
                            deductions.map((item) => (
                                <View key={item.id} style={styles.itemRow}>
                                    <Text style={styles.itemName}>{item.name}</Text>
                                    <Text style={styles.itemSeparator}>:</Text>
                                    <View style={styles.itemAmount}>
                                        <Text>Rp</Text>
                                        <Text>{formatRupiah(Number(item.amount))}</Text>
                                    </View>
                                </View>
                            ))
                        ) : (
                            <Text style={styles.emptyItem}>-</Text>
                        )}
                    </View>
                </View>

                <View style={styles.totalSection}>
                    <View style={styles.totalColumn}>
                        <Text style={styles.totalLabel}>JUMLAH PENDAPATAN</Text>
                        <Text style={styles.itemSeparator}>:</Text>

                        <View style={styles.totalAmount}>
                            <Text>Rp</Text>
                            <Text>{formatRupiah(Number(totalPendapatan))}</Text>
                        </View>
                    </View>

                    <View style={styles.totalColumn}>
                        <Text style={styles.totalLabel}>JUMLAH POTONGAN</Text>
                        <Text style={styles.itemSeparator}>:</Text>

                        <View style={styles.totalAmount}>
                            <Text>Rp</Text>
                            <Text>{formatRupiah(Number(totalPotongan))}</Text>
                        </View>
                    </View>
                </View>

                <View style={styles.bottomSection}>
                    <View style={styles.sectionTHP}>
                        <View style={styles.takeHomePay}>
                            <Text style={styles.takeHomeLabel}>GAJI YANG DITERIMA</Text>
                            <Text style={styles.takeHomeItalic}>(Take Home Pay)</Text>
                        </View>
                        <Text style={styles.itemSeparator}>:</Text>
                        <View style={styles.takeHomeAmount}>
                            <Text>Rp</Text>
                            <Text>{formatRupiah(Number(payroll.net_salary))}</Text>
                        </View>
                    </View>

                    <View style={styles.signatureWrapper}>
                        <View style={styles.signatureSection}>
                            <Text style={styles.signatureText}>Dibuat Oleh :</Text>

                            <Image src="/logo/stempel.png" style={styles.signatureLogo} />

                            <Text style={styles.signatureText}>Admin Payroll</Text>
                        </View>
                    </View>
                </View>
            </Page>
        </Document>
    );
}
